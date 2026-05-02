CREATE OR REPLACE FUNCTION public.sync_person_on_position_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_person_name TEXT;
    v_company_name TEXT;
    v_current_date DATE;
    v_success BOOLEAN := TRUE;
    v_reason TEXT := '同步成功';
    v_new_exists BOOLEAN := FALSE;
BEGIN
    -- 获取人员当前信息和日期
    SELECT name, company_name, current_position_date 
    INTO v_person_name, v_company_name, v_current_date
    FROM person WHERE id = NEW.person_id;

    -- 检查定编表是否存在
    SELECT EXISTS (SELECT 1 FROM org_dept_position WHERE org_name = v_company_name AND dept_name = NEW.to_department AND position_name = NEW.to_position) INTO v_new_exists;

    -- 仅当变动日期 >= 当前主表日期时更新主表
    IF NEW.change_date >= COALESCE(v_current_date, '1900-01-01'::date) THEN
        UPDATE person
        SET 
            department = NEW.to_department,
            current_position = NEW.to_position,
            current_level = COALESCE(NEW.to_level::TEXT, current_level),
            current_position_date = NEW.change_date,
            updated_at = NOW()
        WHERE id = NEW.person_id;
    ELSE
        v_reason := '变动日期早于当前主表日期，仅记录变动不更新主表';
    END IF;

    IF NOT v_new_exists THEN
        v_reason := v_reason || '; 且变动后岗位未在定编管理模块中找到';
    END IF;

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
$function$;