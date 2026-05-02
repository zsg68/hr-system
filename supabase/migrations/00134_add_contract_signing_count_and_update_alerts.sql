-- 1. 添加合同签订次数字段
ALTER TABLE person ADD COLUMN IF NOT EXISTS contract_signing_count INTEGER DEFAULT 0;

-- 2. 更新系统预警函数
CREATE OR REPLACE FUNCTION generate_system_alerts()
RETURNS TEXT AS $$
DECLARE
    today DATE := CURRENT_DATE;
    alert_count INTEGER := 0;
    p_record RECORD;
    position_count INTEGER;
    tenure_years NUMERIC;
BEGIN
    -- 1. 多重职务预警 (兼任职务 >= 3)
    FOR p_record IN (
        SELECT 
            p.id, 
            p.name, 
            p.current_position,
            (SELECT count(*) FROM parttime pt WHERE pt.person_id = p.id) as parttime_count
        FROM person p
        WHERE p.deleted_at IS NULL AND p.person_status = '在职'
    ) LOOP
        position_count := 0;
        IF p_record.current_position IS NOT NULL AND p_record.current_position != '' THEN
            position_count := 1;
        END IF;
        position_count := position_count + p_record.parttime_count;

        IF position_count >= 3 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'multiple_positions' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'multiple_positions', 
                    '多重职务预警', 
                    format('人员 %s 兼任职务数量已达到 %s 个，超过预设上限。', p_record.name, position_count),
                    jsonb_build_object('position_count', position_count, 'current_position', p_record.current_position)
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- 2. 董事任期预警 (>= 3年)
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

    -- 3. 中层岗位任期预警 (>= 6年)
    FOR p_record IN (
        SELECT 
            id, name, current_position, current_position_date
        FROM person
        WHERE deleted_at IS NULL AND person_status = '在职'
        AND (current_position LIKE '%中层%' OR current_level LIKE '%中层%')
        AND current_position_date IS NOT NULL
    ) LOOP
        tenure_years := EXTRACT(YEAR FROM age(today, p_record.current_position_date));
        IF tenure_years >= 6 THEN
            IF NOT EXISTS (
                SELECT 1 FROM alert_event 
                WHERE person_id = p_record.id AND alert_type = 'mid_management_tenure' AND status = 'pending'
            ) THEN
                INSERT INTO alert_event (person_id, person_name, alert_type, rule_name, message, details)
                VALUES (
                    p_record.id, 
                    p_record.name, 
                    'mid_management_tenure', 
                    '中层岗位任期超限预警', 
                    format('人员 %s 在同一中层管理岗位上任职已满 %s 年。', p_record.name, tenure_years),
                    jsonb_build_object('tenure_years', tenure_years, 'position', p_record.current_position, 'start_date', p_record.current_position_date)
                );
                alert_count := alert_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- 4. 合同满两次固定期限预警
    -- 规则：合同签订次数为 2 次且距离最新合同到期时间少于 3 个月
    FOR p_record IN (
        SELECT 
            id, name, contract_signing_count, latest_contract_end_date
        FROM person
        WHERE deleted_at IS NULL AND person_status = '在职'
        AND contract_signing_count = 2
        AND latest_contract_end_date IS NOT NULL
        AND latest_contract_end_date >= today
        AND latest_contract_end_date <= (today + INTERVAL '3 months')
    ) LOOP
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
                    'contract_signing_count', p_record.contract_signing_count, 
                    'latest_contract_end_date', p_record.latest_contract_end_date
                )
            );
            alert_count := alert_count + 1;
        END IF;
    END LOOP;

    RETURN format('扫描完成，共生成 %s 条新预警。', alert_count);
END;
$$ LANGUAGE plpgsql;
