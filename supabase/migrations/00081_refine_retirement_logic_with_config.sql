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
    v_l1 INTEGER;
    v_l2 INTEGER;
    v_l3 INTEGER;
BEGIN
    -- 获取配置的阈值
    SELECT level1_threshold, level2_threshold, level3_threshold INTO v_l1, v_l2, v_l3 FROM retirement_config LIMIT 1;
    IF v_l1 IS NULL THEN v_l1 := 30; END IF;
    IF v_l2 IS NULL THEN v_l2 := 90; END IF;
    IF v_l3 IS NULL THEN v_l3 := 180; END IF;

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
    
    IF v_days_until <= v_l1 THEN v_alert_level := 1;
    ELSIF v_days_until <= v_l2 THEN v_alert_level := 2;
    ELSIF v_days_until <= v_l3 THEN v_alert_level := 3;
    ELSE v_alert_level := 0;
    END IF;

    v_total_months := v_original_age * 12 + v_delay_months;
    v_age_str := (v_total_months / 12)::TEXT || '岁' || 
                 CASE WHEN (v_total_months % 12) > 0 THEN (v_total_months % 12)::TEXT || '个月' ELSE '' END;

    RETURN QUERY SELECT v_revised_date, v_delay_months, v_age_str, v_alert_level, v_days_until;
END;
$$ LANGUAGE plpgsql;

-- 重新更新现有数据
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
WHERE p.person_status = '在职' AND p.deleted_at IS NULL
ON CONFLICT (person_id) DO UPDATE SET
    alert_level = EXCLUDED.alert_level,
    days_until_retirement = EXCLUDED.days_until_retirement,
    last_scanned_at = EXCLUDED.last_scanned_at;
