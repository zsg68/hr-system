-- 创建数据快照表
CREATE TABLE IF NOT EXISTS data_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_month TEXT NOT NULL, -- 格式: YYYY-MM
  table_name TEXT NOT NULL,
  data_json JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  operator_name TEXT DEFAULT '系统自动'
);

-- 创建索引以提高查询效率
CREATE INDEX IF NOT EXISTS idx_data_snapshots_month ON data_snapshots(snapshot_month);
CREATE INDEX IF NOT EXISTS idx_data_snapshots_table ON data_snapshots(table_name);

-- 创建快照生成函数
CREATE OR REPLACE FUNCTION generate_monthly_snapshot(target_month TEXT DEFAULT to_char(CURRENT_DATE, 'YYYY-MM'))
RETURNS TEXT AS $$
DECLARE
    tables_to_backup TEXT[] := ARRAY[
        'person', 
        'company_basic_info', 
        'department_info', 
        'org_dept_position', 
        'position_setup',
        'salary_budget',
        'salary_adjust',
        'salary_payment',
        'staffing_quota'
    ];
    tbl TEXT;
    record_count INTEGER := 0;
BEGIN
    -- 删除同月已存在的快照（如果存在），防止重复
    DELETE FROM data_snapshots WHERE snapshot_month = target_month;

    FOREACH tbl IN ARRAY tables_to_backup LOOP
        EXECUTE format('
            INSERT INTO data_snapshots (snapshot_month, table_name, data_json)
            SELECT %L, %L, COALESCE(jsonb_agg(t), ''[]''::jsonb)
            FROM (SELECT * FROM %I) t', 
            target_month, tbl, tbl
        );
        record_count := record_count + 1;
    END LOOP;

    RETURN format('成功为 %s 生成了 %s 个表的快照', target_month, record_count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建数据恢复函数 (危险操作，仅限管理员)
CREATE OR REPLACE FUNCTION restore_from_snapshot(target_month TEXT)
RETURNS TEXT AS $$
DECLARE
    tables_to_restore TEXT[] := ARRAY[
        'person', 
        'company_basic_info', 
        'department_info', 
        'org_dept_position', 
        'position_setup',
        'salary_budget',
        'salary_adjust',
        'salary_payment',
        'staffing_quota'
    ];
    tbl TEXT;
    snap_record RECORD;
BEGIN
    FOREACH tbl IN ARRAY tables_to_restore LOOP
        -- 获取对应表的快照
        SELECT * INTO snap_record FROM data_snapshots 
        WHERE snapshot_month = target_month AND table_name = tbl;

        IF FOUND THEN
            -- 清空当前表
            EXECUTE format('TRUNCATE TABLE %I CASCADE', tbl);
            
            -- 从 JSONB 恢复数据
            EXECUTE format('
                INSERT INTO %I 
                SELECT * FROM jsonb_populate_recordset(NULL::%I, %L)', 
                tbl, tbl, snap_record.data_json
            );
        END IF;
    END LOOP;

    RETURN format('成功从 %s 快照恢复了数据', target_month);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 开启 pg_cron 调度 (每月1号 0:00)
-- 使用 DO 块来执行，因为 schedule 返回值可能不需要
DO $$
BEGIN
    PERFORM cron.schedule(
        'monthly-snapshot-job', 
        '0 0 1 * *',           
        'SELECT generate_monthly_snapshot()'
    );
EXCEPTION WHEN OTHERS THEN
    -- 如果任务已存在或其他错误，忽略
END $$;
