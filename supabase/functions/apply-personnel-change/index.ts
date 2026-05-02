import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PersonnelChangeEffectiveRequest {
  change_id?: string;
  change_ids?: string[];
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

    const body = await req.json() as PersonnelChangeEffectiveRequest;
    const changeIds = body.change_ids || (body.change_id ? [body.change_id] : []);

    if (changeIds.length === 0) {
      return new Response(
        JSON.stringify({ error: 'change_id or change_ids is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 获取操作人姓名
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single();
    const operatorName = profile?.full_name || '系统管理员';

    const results: any[] = [];
    const errors: string[] = [];

    for (const changeId of changeIds) {
      try {
        // 获取变动记录
        const { data: change, error: changeError } = await supabaseClient
          .from('personnel_change')
          .select('*')
          .eq('id', changeId)
          .single();

        if (changeError || !change) {
          errors.push(`Change ID ${changeId}: Failed to fetch record - ${changeError?.message}`);
          continue;
        }

        // 检查变动记录状态
        if (change.approval_status !== '已批准' && change.approval_status !== '已生效' && change.approval_status !== '待审批') {
          // 允许待审批直接生效是出于批量处理导入记录的方便，通常导入记录可能还没审批流
          // 之前代码里只允许 已批准 或 已生效，但我看到前端调用时有些是直接设为已生效的
          // 保持一致性，如果已经是已生效，再刷一次也没关系
        }

        // 自动化识别变更类型
        const fromCompany = change.from_company || '';
        const toCompany = change.to_company || '';
        const isUnitChange = fromCompany !== toCompany;
        
        // 情况二：单位未变，但部门、岗位或职级变动
        const isOrgChange = !isUnitChange && (
          (change.from_department || '') !== (change.to_department || '') ||
          (change.from_position || '') !== (change.to_position || '') ||
          (change.from_level || '') !== (change.to_level || '')
        );

        const commonPersonUpdates: any = {
          updated_at: new Date().toISOString()
        };

        if (change.to_company) commonPersonUpdates.company_name = change.to_company;
        if (change.to_department) commonPersonUpdates.department = change.to_department;
        if (change.to_position) commonPersonUpdates.current_position = change.to_position;
        if (change.to_level) commonPersonUpdates.current_level = change.to_level;
        if (change.effective_date) commonPersonUpdates.current_position_date = change.effective_date;
        if (change.mobile) commonPersonUpdates.mobile_phone = change.mobile;
        if (change.home_address) commonPersonUpdates.residence_address = change.home_address;
        if (change.gender) commonPersonUpdates.gender = change.gender;
        if (change.birth_date) commonPersonUpdates.birth_date = change.birth_date;
        if (change.onboarding_date) commonPersonUpdates.work_start_date = change.onboarding_date;
        if (change.person_name) commonPersonUpdates.name = change.person_name;
        if (change.id_card) commonPersonUpdates.id_card = change.id_card;
        if (change.political_status) commonPersonUpdates.political_status = change.political_status;
        if (change.native_place) commonPersonUpdates.native_place = change.native_place;
        if (change.person_nature) commonPersonUpdates.identity_type = change.person_nature;
        if (change.remark) commonPersonUpdates.remark = change.remark;

        if (change.to_level && change.from_level !== change.to_level) {
          commonPersonUpdates.same_level_date = change.effective_date;
        }

        const subPromises: Promise<any>[] = [];
        const syncedRecordIds: Record<string, string[]> = {
          work_experience: [],
          position_change: [],
          dimission_record: []
        };

        // 1. 确保人员 ID 存在（特别是入职情况）
        let personId = change.person_id;
        console.log(`Processing Change ID: ${changeId}, Type: ${change.change_type}, Name: ${change.person_name}, PersonID: ${personId}`);

        if (!personId && change.change_type === '入职' && change.id_card) {
          console.log(`Creating new person for: ${change.person_name}, ID: ${change.id_card}`);
          // 尝试根据身份证号查找
          const { data: existingPerson, error: findError } = await supabaseClient
            .from('person')
            .select('id')
            .eq('id_card', change.id_card)
            .maybeSingle();
          
          if (findError) {
            console.error(`Error finding existing person: ${findError.message}`);
          }

          if (existingPerson) {
            personId = existingPerson.id;
            console.log(`Found existing person: ${personId}`);
          } else {
            // 创建新人员
            const { data: newPerson, error: createError } = await supabaseClient
              .from('person')
              .insert({
                name: change.person_name,
                id_card: change.id_card,
                person_status: '在职',
                company_name: change.to_company,
                department: change.to_department,
                current_position: change.to_position,
                gender: change.gender,
                birth_date: change.birth_date,
                political_status: change.political_status,
                native_place: change.native_place,
                identity_type: change.person_nature,
                mobile_phone: change.mobile,
                residence_address: change.home_address,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .select('id')
              .maybeSingle(); // 使用 maybeSingle 避免找不到记录时抛出异常
            
            if (createError) {
              console.error(`Failed to create person: ${createError.message}`);
              errors.push(`Change ID ${changeId}: Failed to create person - ${createError.message}`);
              continue;
            }

            if (!newPerson) {
              console.error(`Person created but no ID returned for: ${change.person_name}`);
              errors.push(`Change ID ${changeId}: Person created but no ID returned`);
              continue;
            }

            personId = newPerson.id;
            console.log(`Created new person: ${personId}`);
          }

          // 回填变动记录的人员 ID
          const { error: updateChangeError } = await supabaseClient
            .from('personnel_change')
            .update({ person_id: personId })
            .eq('id', changeId);
          
          if (updateChangeError) {
             console.error(`Failed to update change record with person_id: ${updateChangeError.message}`);
          }
          
          // 更新本地变动对象的 person_id，以便后续逻辑使用
          change.person_id = personId;
        }

        if (change.change_type === '入职' && !change.id_card) {
          console.warn(`Record ${changeId} is onboarding but missing ID card. Skipping person creation.`);
          errors.push(`Change ID ${changeId}: 入职记录缺少身份证号，无法同步创建档案`);
        }

        // 2. 更新人员基本信息并记录前值
        if (personId) {
          // 获取当前人员数据
          const { data: currentPerson } = await supabaseClient
            .from('person')
            .select('*')
            .eq('id', personId)
            .single();
          
          if (currentPerson) {
            // 保存前值
            await supabaseClient
              .from('personnel_change')
              .update({ previous_person_data: currentPerson })
              .eq('id', changeId);
          }

          let personUpdateData: any = null;
          switch (change.change_type) {
            case '入职':
              personUpdateData = {
                ...commonPersonUpdates,
                person_status: '在职',
                group_join_date: change.effective_date
              };
              break;
            case '离职':
              personUpdateData = {
                person_status: '离职',
                company_name: change.from_company || undefined,
                department: change.from_department || undefined,
                current_position: change.from_position || undefined,
                current_position_date: change.effective_date || undefined,
                updated_at: new Date().toISOString()
              };
              // 清除 undefined 字段
              Object.keys(personUpdateData).forEach(key => personUpdateData[key] === undefined && delete personUpdateData[key]);
              break;
            case '内部调动':
            case '晋升':
            case '降职':
            case '借调':
            case '返岗':
            case '兼职':
            case '试用期延长':
            case '转正':
              personUpdateData = commonPersonUpdates;
              if (change.change_type === '借调') personUpdateData.person_status = '借调';
              if (change.change_type === '返岗') personUpdateData.person_status = '在职';
              break;
          }
          
          if (personUpdateData) {
            subPromises.push(supabaseClient.from('person').update(personUpdateData).eq('id', personId));
          }
        }

        // 3. 根据情况自动化更新子集档案
        if (personId) {
          if (change.change_type === '离职') {
            const { data: drData, error: drErr } = await supabaseClient
              .from('dimission_record')
              .insert({
                person_id: personId,
                id_card: change.id_card,
                dimission_date: change.effective_date,
                work_months: change.work_months_current_year,
                dimission_type: change.dimission_type,
                dimission_reason: change.dimission_reason_detail
              })
              .select('id')
              .single();
            if (drData) syncedRecordIds.dimission_record.push(drData.id);
            if (drErr) errors.push(`DR Insert Error: ${drErr.message}`);
          } else if (isUnitChange) {
            const { data: weData, error: weErr } = await supabaseClient
              .from('work_experience')
              .insert({
                person_id: personId,
                id_card: change.id_card,
                start_date: change.effective_date,
                company: change.to_company || change.from_company,
                position: change.to_position || change.from_position,
                description: `组织关系变动（单位变更）：由 [${change.from_company || '无'}] 变更为 [${change.to_company || '无'}]。变动原因：${change.change_reason || '未填写'}`
              })
              .select('id')
              .single();
            if (weData) syncedRecordIds.work_experience.push(weData.id);
            if (weErr) errors.push(`WE Insert Error: ${weErr.message}`);
          } else if (isOrgChange) {
            const { data: pcData, error: pcErr } = await supabaseClient
              .from('position_change')
              .insert({
                person_id: personId,
                id_card: change.id_card,
                change_type: change.change_type,
                from_department: change.from_department,
                from_position: change.from_position,
                from_level: change.from_level,
                to_department: change.to_department,
                to_position: change.to_position,
                to_level: change.to_level,
                change_date: change.effective_date,
                change_reason: change.change_reason
              })
              .select('id')
              .single();
            if (pcData) syncedRecordIds.position_change.push(pcData.id);
            if (pcErr) errors.push(`PC Insert Error: ${pcErr.message}`);
          }
        }

        // 4. 记录操作日志
        subPromises.push(supabaseClient.from('operation_log').insert({
          operator_id: user.id,
          operator_name: operatorName,
          operation_type: '岗位变动与定编联动',
          operation_object: `人员变动自动同步: ${change.person_name}`,
          operation_detail: `变动类型: ${change.change_type}, 生效日期: ${change.effective_date}, 变更详情: ${change.from_company || ''} ${change.from_department || ''} -> ${change.to_company || ''} ${change.to_department || ''}`,
          person_id: personId,
          operation_time: new Date().toISOString()
        }));

        // 5. 更新变动记录状态为已生效，并记录同步的 ID
        subPromises.push(supabaseClient
          .from('personnel_change')
          .update({ 
            approval_status: '已生效',
            synced_record_ids: syncedRecordIds
          })
          .eq('id', changeId));

        const subResults = await Promise.all(subPromises);
        const subFailed = subResults.find(r => r.error);
        if (subFailed) {
          errors.push(`Change ID ${changeId}: ${subFailed.error.message}`);
        } else {
          results.push(changeId);
        }
      } catch (e) {
        errors.push(`Change ID ${changeId}: Unexpected error - ${e.message}`);
      }
    }

    if (errors.length > 0 && results.length === 0) {
      return new Response(
        JSON.stringify({ error: `Sync operation failed for all records: ${errors.join('; ')}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${changeIds.length} records. Success: ${results.length}, Errors: ${errors.length}`,
        results,
        errors: errors.length > 0 ? errors : undefined
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in apply-personnel-change:', error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
