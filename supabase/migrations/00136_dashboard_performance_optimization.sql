-- 1. 获取基础统计与趋势 (RPC)
CREATE OR REPLACE FUNCTION get_dashboard_monthly_stats(year_val INT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    WITH months AS (
        SELECT generate_series(1, 12) as m
    ),
    entries AS (
        SELECT extract(month from group_join_date) as m, count(*) as count
        FROM person
        WHERE deleted_at IS NULL 
          AND extract(year from group_join_date) = year_val
        GROUP BY 1
    ),
    dimissions AS (
        SELECT extract(month from dimission_date) as m, count(*) as count
        FROM dimission_record
        WHERE extract(year from dimission_date) = year_val
        GROUP BY 1
    ),
    changes AS (
        SELECT 
            extract(month from change_date) as m,
            count(*) FILTER (WHERE change_type = '晋升') as promotion,
            count(*) FILTER (WHERE change_type = '平调') as transfer,
            count(*) FILTER (WHERE change_type = '降职') as demotion,
            count(*) FILTER (WHERE change_type = '轮岗') as rotation
        FROM position_change
        WHERE extract(year from change_date) = year_val
        GROUP BY 1
    )
    SELECT jsonb_agg(
        jsonb_build_object(
            'month', m.m || '月',
            'entry', COALESCE(e.count, 0),
            'departure', COALESCE(d.count, 0),
            'promotion', COALESCE(c.promotion, 0),
            'transfer', COALESCE(c.transfer, 0),
            'demotion', COALESCE(c.demotion, 0),
            'rotation', COALESCE(c.rotation, 0)
        ) ORDER BY m.m
    ) INTO result
    FROM months m
    LEFT JOIN entries e ON e.m = m.m
    LEFT JOIN dimissions d ON d.m = m.m
    LEFT JOIN changes c ON c.m = m.m;

    RETURN result;
END;
$$;

-- 2. 获取职级分布统计 (RPC)
CREATE OR REPLACE FUNCTION get_dashboard_level_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    WITH level_counts AS (
        SELECT COALESCE(current_level, '未设职级') as name, count(*) as value
        FROM person
        WHERE person_status = '在职' AND deleted_at IS NULL
        GROUP BY 1
    ),
    company_counts AS (
        SELECT 
            COALESCE(company_name, '未知单位') as company,
            COALESCE(current_level, '未设职级') as level,
            count(*) as count
        FROM person
        WHERE person_status = '在职' AND deleted_at IS NULL
        GROUP BY 1, 2
    ),
    company_json AS (
        SELECT 
            company as name,
            jsonb_object_agg(level, count) as levels
        FROM company_counts
        GROUP BY 1
    )
    SELECT jsonb_build_object(
        'proportion', (SELECT jsonb_agg(jsonb_build_object('name', name, 'value', value)) FROM level_counts),
        'structure', (SELECT jsonb_agg(levels || jsonb_build_object('name', name)) FROM company_json)
    ) INTO result;

    RETURN result;
END;
$$;

-- 3. 获取人才结构统计 (RPC)
CREATE OR REPLACE FUNCTION get_dashboard_talent_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    WITH level_stats AS (
        SELECT COALESCE(current_level, '未知') as name, count(*) as value
        FROM person
        WHERE person_status = '在职' AND deleted_at IS NULL
        GROUP BY 1
    ),
    title_stats AS (
        SELECT COALESCE(professional_technical_title, '无职称') as name, count(*) as value
        FROM person
        WHERE person_status = '在职' AND deleted_at IS NULL
        GROUP BY 1
    ),
    category_stats AS (
        SELECT COALESCE(position_category, '未分类') as name, count(*) as value
        FROM person
        WHERE person_status = '在职' AND deleted_at IS NULL
        GROUP BY 1
    )
    SELECT jsonb_build_object(
        'levels', (SELECT jsonb_agg(jsonb_build_object('name', name, 'value', value)) FROM level_stats),
        'titles', (SELECT jsonb_agg(jsonb_build_object('name', name, 'value', value)) FROM title_stats),
        'categories', (SELECT jsonb_agg(jsonb_build_object('name', name, 'value', value)) FROM category_stats)
    ) INTO result;

    RETURN result;
END;
$$;

-- 4. 获取部门分布统计 (RPC)
CREATE OR REPLACE FUNCTION get_dashboard_dept_stats(year_val INT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
BEGIN
    WITH dept_counts AS (
        SELECT 
            COALESCE(company_name, '未知单位') as company,
            COALESCE(department, '待定部门') as dept,
            count(*) as total,
            count(*) FILTER (WHERE person_status = '在职') as active
        FROM person
        WHERE deleted_at IS NULL
        GROUP BY 1, 2
    )
    SELECT jsonb_agg(
        jsonb_build_object(
            'company', company,
            'dept', dept,
            'total', total,
            'active', active
        )
    ) INTO result
    FROM dept_counts;

    RETURN result;
END;
$$;
