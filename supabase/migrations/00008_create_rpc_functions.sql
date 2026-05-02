-- 创建日期格式转换函数（YYYY-MM-DD 转 xxxx.xx）
CREATE OR REPLACE FUNCTION format_date_to_display(input_date date)
RETURNS text
LANGUAGE plpgsql
AS $$
BEGIN
  IF input_date IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN to_char(input_date, 'YYYY.MM');
END;
$$;

-- 创建日期格式转换函数（xxxx.xx 转 YYYY-MM-DD）
CREATE OR REPLACE FUNCTION parse_date_from_display(input_text text)
RETURNS date
LANGUAGE plpgsql
AS $$
DECLARE
  year_part text;
  month_part text;
BEGIN
  IF input_text IS NULL OR input_text = '' THEN
    RETURN NULL;
  END IF;
  
  -- 处理 xxxx.xx 格式
  IF input_text ~ '^\d{4}\.\d{1,2}$' THEN
    year_part := split_part(input_text, '.', 1);
    month_part := lpad(split_part(input_text, '.', 2), 2, '0');
    RETURN (year_part || '-' || month_part || '-01')::date;
  END IF;
  
  -- 处理 xxxx-xx-xx 格式
  IF input_text ~ '^\d{4}-\d{1,2}-\d{1,2}$' THEN
    RETURN input_text::date;
  END IF;
  
  RETURN NULL;
END;
$$;

-- 创建简历生成RPC函数
CREATE OR REPLACE FUNCTION generate_resume(p_person_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  resume_items jsonb := '[]'::jsonb;
  edu_record record;
  work_record record;
  sub_exp_record record;
  start_date date;
  current_item jsonb;
  sub_experiences text[];
  sub_exp_text text;
BEGIN
  -- 1. 找出全日制最高学历作为起点
  SELECT e.start_date INTO start_date
  FROM education e
  WHERE e.person_id = p_person_id 
    AND e.education_type = '全日制'
    AND e.is_highest_education = true
  ORDER BY e.start_date ASC
  LIMIT 1;
  
  -- 如果没有全日制最高学历，使用最早的教育经历
  IF start_date IS NULL THEN
    SELECT e.start_date INTO start_date
    FROM education e
    WHERE e.person_id = p_person_id
    ORDER BY e.start_date ASC
    LIMIT 1;
  END IF;
  
  -- 2. 合并教育经历和工作经历，按时间排序
  FOR edu_record IN
    SELECT 
      start_date as sd,
      end_date as ed,
      school || major || education_level::text || '学习' as content,
      'education' as type
    FROM education
    WHERE person_id = p_person_id AND start_date >= COALESCE(start_date, '1900-01-01'::date)
    
    UNION ALL
    
    SELECT 
      start_date as sd,
      COALESCE(end_date, now()::date) as ed,
      company || position as content,
      'work' as type
    FROM work_experience
    WHERE person_id = p_person_id AND start_date >= COALESCE(start_date, '1900-01-01'::date)
    
    ORDER BY sd ASC, ed ASC
  LOOP
    current_item := jsonb_build_object(
      'start_date', format_date_to_display(edu_record.sd),
      'end_date', format_date_to_display(edu_record.ed),
      'content', edu_record.content,
      'type', edu_record.type
    );
    
    -- 如果是工作经历，查找对应的子经历
    IF edu_record.type = 'work' THEN
      sub_experiences := ARRAY[]::text[];
      
      FOR sub_exp_record IN
        SELECT 
          wse.start_date,
          wse.end_date,
          wse.content,
          wse.sub_type,
          we.start_date as work_start,
          we.end_date as work_end
        FROM work_sub_experience wse
        JOIN work_experience we ON wse.work_experience_id = we.id
        WHERE wse.person_id = p_person_id
          AND we.start_date = edu_record.sd
          AND COALESCE(we.end_date, now()::date) = edu_record.ed
        ORDER BY wse.start_date ASC
      LOOP
        -- 判断子经历是否完全包含在当前工作经历时间段内
        IF sub_exp_record.start_date >= sub_exp_record.work_start 
           AND sub_exp_record.end_date <= COALESCE(sub_exp_record.work_end, now()::date) THEN
          sub_exp_text := format_date_to_display(sub_exp_record.start_date) || '--' || 
                         format_date_to_display(sub_exp_record.end_date) || ' ' || 
                         sub_exp_record.content;
          sub_experiences := array_append(sub_experiences, sub_exp_text);
        END IF;
      END LOOP;
      
      IF array_length(sub_experiences, 1) > 0 THEN
        current_item := current_item || jsonb_build_object('sub_experiences', to_jsonb(sub_experiences));
      END IF;
    END IF;
    
    resume_items := resume_items || jsonb_build_array(current_item);
  END LOOP;
  
  RETURN resume_items;
END;
$$;

-- 创建统计RPC函数：按公司统计人员数量
CREATE OR REPLACE FUNCTION get_person_count_by_company()
RETURNS TABLE(company_name text, person_count bigint)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    p.company_name,
    COUNT(*) as person_count
  FROM person p
  WHERE p.person_status = '在职'
  GROUP BY p.company_name
  ORDER BY person_count DESC;
$$;

-- 创建统计RPC函数：按职级统计人员数量
CREATE OR REPLACE FUNCTION get_person_count_by_level()
RETURNS TABLE(job_level job_level, person_count bigint)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    p.current_level,
    COUNT(*) as person_count
  FROM person p
  WHERE p.person_status = '在职'
  GROUP BY p.current_level
  ORDER BY p.current_level;
$$;