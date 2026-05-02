-- 1. 扩展 operation_type 枚举
ALTER TYPE operation_type ADD VALUE IF NOT EXISTS '岗位变动与定编联动';

-- 2. 改进 sync_person_on_position_change 函数，加入更详细的逻辑
CREATE OR REPLACE FUNCTION public.sync_person_on_position_change()
RETURNS TRIGGER AS $$
DECLARE
    v_person_name TEXT;
    v_company_name TEXT;
    v_old_dept TEXT;
    v_old_pos TEXT;
    v_success BOOLEAN := TRUE;
    v_reason TEXT := '同步成功';
    v_old_exists BOOLEAN := FALSE;
    v_new_exists BOOLEAN := FALSE;
BEGIN
    -- 获取人员信息
    SELECT name, company_name, department, current_position 
    INTO v_person_name, v_company_name, v_old_dept, v_old_pos
    FROM person WHERE id = NEW.person_id;

    -- 检查定编表是否存在
    SELECT EXISTS (SELECT 1 FROM org_dept_position WHERE org_name = v_company_name AND dept_name = NEW.from_department AND position_name = NEW.from_position) INTO v_old_exists;
    SELECT EXISTS (SELECT 1 FROM org_dept_position WHERE org_name = v_company_name AND dept_name = NEW.to_department AND position_name = NEW.to_position) INTO v_new_exists;

    IF NOT v_new_exists THEN
        v_success := FALSE;
        v_reason := '变动后岗位未在定编管理模块中找到';
    END IF;

    -- 更新 person 表 (这会触发 person 的 staffing 联动)
    UPDATE person
    SET 
        department = NEW.to_department,
        current_position = NEW.to_position,
        current_level = COALESCE(NEW.to_level, current_level),
        current_position_date = NEW.change_date,
        updated_at = NOW()
    WHERE id = NEW.person_id;

    -- 记录操作日志
    INSERT INTO operation_log (
        operator_name,
        operation_time,
        operation_type,
        operation_object,
        operation_detail,
        person_id
    ) VALUES (
        '系统',
        NOW(),
        '岗位变动与定编联动',
        v_person_name,
        format('变动前岗位: %s/%s; 变动后岗位: %s/%s; 更新结果: %s', 
            NEW.from_department, NEW.from_position, 
            NEW.to_department, NEW.to_position, 
            v_reason),
        NEW.person_id
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
