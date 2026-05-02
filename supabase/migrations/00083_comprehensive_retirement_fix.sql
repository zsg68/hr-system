-- 1. 完善退休预警表 RLS 策略，确保管理员和相关人员可见
ALTER TABLE retirement_alert ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_select_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "company_hr_select_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "dept_head_select_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "auth_insert_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "auth_update_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "auth_delete_retirement_alert" ON retirement_alert;

-- 管理员可以查看、修改、删除所有数据
CREATE POLICY "admin_manage_retirement_alert" ON retirement_alert
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role IN ('system_admin', 'group_hr_admin')
  )
);

-- 子公司人事可以查看本单位数据
CREATE POLICY "company_hr_view_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'company_hr_staff'
    AND company_name = retirement_alert.company_name
  )
);

-- 部门负责人可以查看本单位数据 (根据业务需求，可能只需看本部门，但通常看板看全公司)
CREATE POLICY "dept_head_view_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'department_head'
    AND company_name = retirement_alert.company_name
  )
);

-- 2. 确保触发器函数是 SECURITY DEFINER 且逻辑严密
CREATE OR REPLACE FUNCTION tr_sync_retirement_alert()
RETURNS TRIGGER 
SECURITY DEFINER
AS $$
DECLARE
    r RECORD;
BEGIN
    -- 仅对在职且未删除的人员进行同步
    IF NEW.person_status = '在职' AND NEW.deleted_at IS NULL THEN
        -- 计算退休数据
        SELECT * INTO r FROM calculate_retirement_data(NEW.birth_date, NEW.gender);
        
        IF FOUND THEN
            INSERT INTO retirement_alert (
                person_id, name, gender, department, company_name, 
                birth_date, retirement_date, delay_months, retirement_age, 
                days_until_retirement, alert_level, last_scanned_at
            ) VALUES (
                NEW.id, NEW.name, NEW.gender, NEW.department, NEW.company_name,
                NEW.birth_date, r.revised_date, r.delay_months, r.age_str,
                r.days_until, r.alert_level, NOW()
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
        END IF;
    ELSE
        -- 非在职人员删除预警
        DELETE FROM retirement_alert WHERE person_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. 完善全量同步 RPC
CREATE OR REPLACE FUNCTION rpc_scan_retirement_alerts()
RETURNS void 
SECURITY DEFINER
AS $$
BEGIN
    -- 清理
    TRUNCATE retirement_alert;
    
    -- 重新加载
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

-- 4. 执行初始化
SELECT rpc_scan_retirement_alerts();
