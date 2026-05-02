import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RevertImportRequest {
  batch_id: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabaseClient.auth.getUser(token);

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { batch_id } = await req.json() as RevertImportRequest;

    if (!batch_id) {
      return new Response(
        JSON.stringify({ error: 'batch_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 获取导入历史记录
    const { data: history, error: historyErr } = await supabaseClient
      .from('import_history')
      .select('*')
      .eq('id', batch_id)
      .single();

    if (historyErr || !history) {
      throw new Error('找不到该导入批次记录');
    }

    if (history.status === '已撤销') {
      throw new Error('该批次已在撤销状态');
    }

    // 获取该批次的所有变动记录
    const { data: changes, error: changesErr } = await supabaseClient
      .from('personnel_change')
      .select('*')
      .eq('import_batch_id', batch_id);

    if (changesErr) throw changesErr;

    const results = {
      reverted_changes: 0,
      reverted_persons: 0,
      deleted_subsets: 0,
      errors: [] as string[]
    };

    for (const change of changes) {
      try {
        // 1. 如果已生效，尝试回滚人员档案
        if (change.approval_status === '已生效' && change.person_id) {
          if (change.previous_person_data) {
            const { error: personErr } = await supabaseClient
              .from('person')
              .update(change.previous_person_data)
              .eq('id', change.person_id);
            if (!personErr) results.reverted_persons++;
            else results.errors.push(`人员回滚失败 (${change.person_name}): ${personErr.message}`);
          }

          // 2. 删除同步产生的子集记录
          if (change.synced_record_ids) {
            const ids = change.synced_record_ids;
            if (ids.work_experience?.length > 0) {
              await supabaseClient.from('work_experience').delete().in('id', ids.work_experience);
              results.deleted_subsets += ids.work_experience.length;
            }
            if (ids.position_change?.length > 0) {
              await supabaseClient.from('position_change').delete().in('id', ids.position_change);
              results.deleted_subsets += ids.position_change.length;
            }
          }
        }

        // 3. 删除变动记录
        const { error: delErr } = await supabaseClient
          .from('personnel_change')
          .delete()
          .eq('id', change.id);
        if (!delErr) results.reverted_changes++;
        else results.errors.push(`变动记录删除失败 (${change.person_name}): ${delErr.message}`);

      } catch (err: any) {
        results.errors.push(`处理变动记录 ${change.id} 时出错: ${err.message}`);
      }
    }

    // 更新导入历史状态
    await supabaseClient
      .from('import_history')
      .update({ status: '已撤销' })
      .eq('id', batch_id);

    // 记录撤销日志
    await supabaseClient.from('operation_log').insert({
      operator_id: user.id,
      operator_name: '系统管理员', // 简化，实际可从 profile 获取
      operation_type: '修改',
      operation_object: '导入撤销',
      operation_detail: `撤销批次 ${batch_id}, 涉及变动记录: ${results.reverted_changes}, 档案回滚: ${results.reverted_persons}`,
      operation_time: new Date().toISOString()
    });

    return new Response(
      JSON.stringify({ success: true, results }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
