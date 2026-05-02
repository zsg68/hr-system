CREATE OR REPLACE FUNCTION get_dashboard_initial_data(year_val INT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
    v_org_summary JSONB;
    v_monthly_stats JSONB;
    v_dept_stats JSONB;
    v_level_stats JSONB;
    v_talent_stats JSONB;
BEGIN
    -- 1. 组织架构总览 (修正调用 get_org_counts 的方式)
    SELECT jsonb_agg(t) INTO v_org_summary 
    FROM (
        SELECT name, person_count as count, 'company' as type 
        FROM get_org_counts(NULL)
    ) t;

    -- 2. 月度趋势 (调用已有的 RPC)
    v_monthly_stats := get_dashboard_monthly_stats(year_val);

    -- 3. 部门统计 (调用已有的 RPC)
    v_dept_stats := get_dashboard_dept_stats(year_val);

    -- 4. 职级统计 (调用已有的 RPC)
    v_level_stats := get_dashboard_level_stats();

    -- 5. 人才结构 (调用已有的 RPC)
    v_talent_stats := get_dashboard_talent_stats();

    -- 组装结果
    result = jsonb_build_object(
        'org_summary', COALESCE(v_org_summary, '[]'::jsonb),
        'monthly_stats', COALESCE(v_monthly_stats, '[]'::jsonb),
        'dept_stats', COALESCE(v_dept_stats, '[]'::jsonb),
        'level_stats', COALESCE(v_level_stats, '{}'::jsonb),
        'talent_stats', COALESCE(v_talent_stats, '{}'::jsonb)
    );
    
    RETURN result;
END;
$$;
