CREATE OR REPLACE FUNCTION generate_system_alerts()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    today DATE := CURRENT_DATE;
    alert_count INTEGER := 0;
    p_record RECORD;
    tenure_years NUMERIC;
BEGIN
    -- 1. 兼岗超限预警 (兼岗数量 > 3)
    FOR p_record IN (
        SELECT 
            p.id, 
            p.name, 
            p.current_position,
            (SELECT count(*) FROM parttime pt WHERE pt.person_id = p.id) as parttime_count
        FROM person p
        WHERE p.deleted_at IS NULL AND p.person_status = '在职'
    ) LOOP
        IF p_record.parttime_count > 3 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'excessive_parttime' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'excessive_parttime', 
                    '兼岗超限预警', 
                    format('人员 %s 当前兼岗数量为 %s 个，超过规定的3个上限。', p_record.name, p_record.parttime_count),
                    jsonb_build_object('parttime_count', p_record.parttime_count, 'current_position', p_record.current_position)
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- 2. 任期超限预警 (任职满 6 年)
    FOR p_record IN (
        SELECT 
            id, name, current_position, current_position_date
        FROM person
        WHERE deleted_at IS NULL AND person_status = '在职'
        AND current_position_date IS NOT NULL
    ) LOOP
        tenure_years := EXTRACT(YEAR FROM age(today, p_record.current_position_date));
        IF tenure_years >= 6 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'tenure_limit' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'tenure_limit', 
                    '任期超限预警', 
                    format('人员 %s 在当前岗位上任职已满 %s 年。', p_record.name, tenure_years),
                    jsonb_build_object('tenure_years', tenure_years, 'position', p_record.current_position, 'start_date', p_record.current_position_date)
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- 3. 董事任期预警 (>= 3年)
    FOR p_record IN (
        SELECT 
            id, name, current_position, current_position_date
        FROM person
        WHERE deleted_at IS NULL AND person_status = '在职'
        AND (current_position LIKE '%董事%' OR position_category = '董事')
        AND current_position_date IS NOT NULL
    ) LOOP
        tenure_years := EXTRACT(YEAR FROM age(today, p_record.current_position_date));
        IF tenure_years >= 3 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'director_tenure' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'director_tenure', 
                    '董事任期超限预警', 
                    format('人员 %s 担任董事职务已满 %s 年。', p_record.name, tenure_years),
                    jsonb_build_object('tenure_years', tenure_years, 'position', p_record.current_position, 'start_date', p_record.current_position_date)
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- 4. 合同满两次固定期限预警 (改为从 contract 表统计次数)
    FOR p_record IN (
        SELECT 
            p.id, 
            p.name, 
            (SELECT count(*) FROM contract c WHERE c.person_id = p.id) as current_contract_count,
            p.latest_contract_end_date
        FROM person p
        WHERE p.deleted_at IS NULL AND p.person_status = '在职'
        AND p.latest_contract_end_date IS NOT NULL
        AND p.latest_contract_end_date >= today
        AND p.latest_contract_end_date <= (today + INTERVAL '3 months')
    ) LOOP
        IF p_record.current_contract_count = 2 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'contract_two_terms' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'contract_two_terms', 
                    '合同满两次转无固定期限预警', 
                    format('人员 %s 已签订两次固定期限合同，当前合同将于 %s 到期，需提醒转为无固定期限合同。', p_record.name, p_record.latest_contract_end_date),
                    jsonb_build_object(
                        'contract_signing_count', p_record.current_contract_count, 
                        'latest_contract_end_date', p_record.latest_contract_end_date
                    )
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    RETURN format('扫描完成，共生成 %s 条新预警。', alert_count);
END;
$$;
