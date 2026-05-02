-- 1. 为 retirement_alert 添加 person_id 唯一约束，并清理重复项
DELETE FROM retirement_alert a USING retirement_alert b 
WHERE a.id < b.id AND a.person_id = b.person_id;

-- 尝试添加唯一约束，如果不成功（说明已经有了或者不支持），先跳过，后面用普通插入
ALTER TABLE retirement_alert DROP CONSTRAINT IF EXISTS retirement_alert_person_id_key;
ALTER TABLE retirement_alert ADD CONSTRAINT retirement_alert_person_id_key UNIQUE (person_id);

-- 2. 创建退休预警计算函数
CREATE OR REPLACE FUNCTION calculate_retirement_data(p_birth_date DATE, p_gender TEXT)
RETURNS TABLE(revised_date DATE, delay_months INTEGER, age_str TEXT, alert_level INTEGER, days_until INTEGER) AS $$
DECLARE
    v_delay_months INTEGER := 0;
    v_original_age INTEGER;
    v_revised_date DATE;
    v_months_since_start INTEGER;
    v_total_months INTEGER;
    v_age_str TEXT;
    v_alert_level INTEGER := 0;
    v_days_until INTEGER;
BEGIN
    IF p_gender = '女' THEN
        v_original_age := 50;
        IF p_birth_date >= '1975-01-01' THEN
            v_months_since_start := (EXTRACT(YEAR FROM p_birth_date) - 1975) * 12 + EXTRACT(MONTH FROM p_birth_date) - 1;
            v_delay_months := LEAST(60, FLOOR(v_months_since_start / 2.0) + 1);
        END IF;
    ELSE
        -- 默认 男
        v_original_age := 60;
        IF p_birth_date >= '1965-01-01' THEN
            v_months_since_start := (EXTRACT(YEAR FROM p_birth_date) - 1965) * 12 + EXTRACT(MONTH FROM p_birth_date) - 1;
            v_delay_months := LEAST(36, FLOOR(v_months_since_start / 4.0) + 1);
        END IF;
    END IF;

    v_revised_date := date_trunc('month', (p_birth_date + (v_original_age * 12 + v_delay_months) * INTERVAL '1 month'))::DATE;
    v_days_until := (v_revised_date - CURRENT_DATE);
    
    IF v_days_until <= 30 THEN v_alert_level := 1;
    ELSIF v_days_until <= 90 THEN v_alert_level := 2;
    ELSIF v_days_until <= 180 THEN v_alert_level := 3;
    ELSE v_alert_level := 0;
    END IF;

    v_total_months := v_original_age * 12 + v_delay_months;
    v_age_str := (v_total_months / 12)::TEXT || '岁' || 
                 CASE WHEN (v_total_months % 12) > 0 THEN (v_total_months % 12)::TEXT || '个月' ELSE '' END;

    RETURN QUERY SELECT v_revised_date, v_delay_months, v_age_str, v_alert_level, v_days_until;
END;
$$ LANGUAGE plpgsql;

-- 3. 创建触发器函数
CREATE OR REPLACE FUNCTION tr_sync_retirement_alert()
RETURNS TRIGGER AS $$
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

-- 4. 绑定触发器
DROP TRIGGER IF EXISTS tr_person_retirement_sync ON person;
CREATE TRIGGER tr_person_retirement_sync
AFTER INSERT OR UPDATE ON person
FOR EACH ROW
EXECUTE FUNCTION tr_sync_retirement_alert();

-- 5. 初始化数据
INSERT INTO retirement_alert (
    id, person_id, name, gender, department, company_name, 
    birth_date, retirement_date, delay_months, retirement_age, 
    days_until_retirement, alert_level, last_scanned_at, created_at
)
SELECT 
    gen_random_uuid(), p.id, p.name, p.gender, p.department, p.company_name,
    p.birth_date, r.revised_date, r.delay_months, r.age_str,
    r.days_until, r.alert_level, NOW(), NOW()
FROM person p,
LATERAL calculate_retirement_data(p.birth_date, p.gender) r
WHERE p.person_status = '在职' AND p.deleted_at IS NULL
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
