import { createClient } from 'npm:@supabase/supabase-js@2.42.0'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

    // 1. 获取清理配置
    const { data: configData, error: configError } = await supabase
      .from('system_config')
      .select('value')
      .eq('key', 'backup_cleanup_settings')
      .single()

    if (configError) throw configError
    const settings = configData.value as {
      enabled: boolean
      retention_days: number
      backup_bucket: string
    }

    if (!settings.enabled && req.headers.get('x-manual') !== 'true') {
      return new Response(JSON.stringify({ message: '自动清理功能已禁用' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const retentionDays = settings.retention_days || 180
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays)

    // 2. 查询过期的备份记录
    const { data: expiredBackups, error: fetchError } = await supabase
      .from('backup_record')
      .select('*')
      .lt('backup_time', cutoffDate.toISOString())

    if (fetchError) throw fetchError

    if (!expiredBackups || expiredBackups.length === 0) {
      return new Response(JSON.stringify({ message: '没有需要清理的过期备份', count: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const deletedFiles: string[] = []
    const deletedRecordIds: string[] = []

    for (const record of expiredBackups) {
      if (record.file_path) {
        // file_path 可能是以逗号分隔的多个路径
        const paths = record.file_path.split(',').map((p: string) => p.trim())
        
        // 删除存储文件
        const { data: removedFiles, error: storageError } = await supabase.storage
          .from(settings.backup_bucket || 'backups')
          .remove(paths)

        if (storageError) {
          console.error(`删除文件失败: ${record.file_path}`, storageError.message)
        } else if (removedFiles) {
          deletedFiles.push(...removedFiles.map(f => f.name))
        }
      }
      deletedRecordIds.push(record.id)
    }

    // 3. 删除数据库记录
    if (deletedRecordIds.length > 0) {
      const { error: deleteError } = await supabase
        .from('backup_record')
        .delete()
        .in('id', deletedRecordIds)

      if (deleteError) throw deleteError
    }

    // 4. 记录操作日志
    await supabase.from('operation_log').insert({
      operator_name: '系统自动清理',
      operation_type: '自动清理备份',
      operation_content: `自动清理了 ${deletedRecordIds.length} 条超过 ${retentionDays} 天的备份记录。删除文件: ${deletedFiles.length} 个。`,
      operation_status: '成功',
      operation_time: new Date().toISOString()
    })

    return new Response(JSON.stringify({ 
      success: true, 
      message: `成功清理了 ${deletedRecordIds.length} 条备份记录`,
      deleted_records: deletedRecordIds.length,
      deleted_files: deletedFiles.length,
      file_list: deletedFiles
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (err) {
    console.error('Cleanup error:', err)
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
