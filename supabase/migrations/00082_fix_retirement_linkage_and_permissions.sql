-- 1. 将触发器函数改为 SECURITY DEFINER，确保同步时有权限写入 retirement_alert
CREATE OR REPLACE FUNCTION tr_sync_retirement_alert()
RETURNS TRIGGER 
SECURITY DEFINER
AS $$
DECLARE
    r RECORD;
BEGIN
    IF NEW.person_status = '在职' AND NEW.deleted_at IS NULL THEN
        SELECT * INTO r FROM calculate_retirement_data(NEW.birth_date, NEW.gender);
        
        INSERT INTO retirement_alert (
            id, person_id, name, gender, department, company_name, 
            birth_date, retirement_date, delay_months, retirement_age, 
            days_until_retirement, alert_level, last_scanned_at, created_at
        ) VALUES (
            gen_random_uuid(), NEW.id, NEW.name, NEW.gender, NEW.department, NEW.company_name,
            NEW.birth_date, r.revised_date, r.delay_months, r.age_str,
            r.days_until, r.alert_level, NOW(), NOW()
        )
        ON CONFLICT (person_id) DO UPDATE SET
            name = EXCLUDED.name,
            gender = EXCLUDED.gender,
            department = EXCLUDED.department,
            company_name = EXCLUDED.company_name,
            birth_date = EXCLUDED.birth_date,
            retirement_date = EXCLUDED.retirement_date,
            delay_months = EXCLUDED.delay_months,
            retirement_age = EXCLUDED.retirement_age,
            days_until_retirement = EXCLUDED.days_until_retirement,
            alert_level = EXCLUDED.alert_level,
            last_scanned_at = EXCLUDED.last_scanned_at;
    ELSE
        DELETE FROM retirement_alert WHERE person_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. 创建一个 RPC 函数用于全量扫描，也设为 SECURITY DEFINER
CREATE OR REPLACE FUNCTION rpc_scan_retirement_alerts()
RETURNS void 
SECURITY DEFINER
AS $$
BEGIN
    -- 清除旧预警
    DELETE FROM retirement_alert;

    -- 重新插入所有在职人员的预警信息
    INSERT INTO retirement_alert (
        person_id, name, gender, department, company_name, 
        birth_date, retirement_date, delay_months, retirement_age, 
        days_until_retirement, alert_level, last_scanned_at
    )
    SELECT 
        p.id, p.name, p.gender, p.department, p.company_name,
        p.birth_date, r.revised_date, r.delay_months, r.age_str,
        r.days_until, r.alert_level, NOW()
    FROM person p,
    LATERAL calculate_retirement_data(p.birth_date, p.gender) r
    WHERE p.person_status = '在职' AND p.deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- 3. 确保 RLS 策略允许管理员查看所有数据
DROP POLICY IF EXISTS "admin_select_retirement_alert" ON retirement_alert;
CREATE POLICY "admin_select_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (is_admin(auth.uid()));

-- 4. 再次执行一次全量初始化，确保数据存在
SELECT rpc_scan_retirement_alerts();
