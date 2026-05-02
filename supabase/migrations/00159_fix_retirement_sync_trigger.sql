CREATE OR REPLACE FUNCTION public.tr_sync_retirement_alert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    r RECORD;
BEGIN
    -- 仅对在职、未删除且 必须有出生日期和性别 的人员进行同步
    IF NEW.person_status = '在职' AND NEW.deleted_at IS NULL AND NEW.birth_date IS NOT NULL AND NEW.gender IS NOT NULL THEN
        -- 计算退休数据
        SELECT * INTO r FROM calculate_retirement_data(NEW.birth_date, NEW.gender);
        
        IF FOUND AND r.revised_date IS NOT NULL THEN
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
        -- 非在职人员 或 缺失关键信息人员 删除预警
        DELETE FROM retirement_alert WHERE person_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$function$;