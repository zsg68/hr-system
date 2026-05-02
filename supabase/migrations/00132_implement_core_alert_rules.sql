-- 创建预警事件表
CREATE TABLE IF NOT EXISTS alert_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES person(id) ON DELETE CASCADE,
  person_name TEXT NOT NULL,
  alert_type TEXT NOT NULL, -- 'multiple_positions', 'director_tenure', 'mid_management_tenure'
  rule_name TEXT NOT NULL,
  message TEXT NOT NULL,
  details JSONB,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'handled', 'ignored')),
  is_first_time BOOLEAN DEFAULT TRUE,
  triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  handled_at TIMESTAMP WITH TIME ZONE,
  handled_by UUID REFERENCES profiles(id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_alert_event_person_id ON alert_event(person_id);
CREATE INDEX IF NOT EXISTS idx_alert_event_status ON alert_event(status);

-- 预警扫描与生成函数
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
    -- 计算规则：person.current_position (算1个) + parttime (算其余)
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
            -- 检查是否已存在活跃预警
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

    RETURN format('扫描完成，共生成 %s 条新预警。', alert_count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
