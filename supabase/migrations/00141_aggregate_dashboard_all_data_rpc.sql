CREATE OR REPLACE FUNCTION get_dashboard_all_data(year_val INT)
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
    v_salary_analysis JSONB;
    v_change_analysis JSONB;
    
    -- 薪酬分析辅助变量
    v_salary_distribution JSONB;
    v_salary_total_employees BIGINT;
    v_salary_avg_months NUMERIC;
    
    -- 异动分析辅助变量
    v_p_changes JSONB;
BEGIN
    -- 1. 组织架构总览
    SELECT jsonb_agg(t) INTO v_org_summary 
    FROM (
        SELECT name, person_count as count, 'company' as type 
        FROM get_org_counts(NULL)
    ) t;

    -- 2. 月度趋势
    v_monthly_stats := get_dashboard_monthly_stats(year_val);

    -- 3. 部门统计
    v_dept_stats := get_dashboard_dept_stats(year_val);

    -- 4. 职级统计
    v_level_stats := get_dashboard_level_stats();

    -- 5. 人才结构
    v_talent_stats := get_dashboard_talent_stats();

    -- 6. 薪酬分析 (搬迁原有 logic)
    SELECT jsonb_agg(d) INTO v_salary_distribution FROM get_work_years_distribution(year_val) d;
    SELECT SUM(count) INTO v_salary_total_employees FROM get_work_years_distribution(year_val);
    SELECT CASE WHEN SUM(count) > 0 THEN (SUM(months * count) / SUM(count))::NUMERIC(10,1) ELSE 0 END 
    INTO v_salary_avg_months FROM get_work_years_distribution(year_val);
    
    v_salary_analysis := jsonb_build_object(
        'totalEmployees', COALESCE(v_salary_total_employees, 0),
        'monthDistribution', COALESCE(v_salary_distribution, '[]'::jsonb),
        'averageMonths', COALESCE(v_salary_avg_months, 0)
    );

    -- 7. 异动分析 (搬迁原有 logic - 简化为获取原始数据由前端处理，或者直接在后端处理)
    -- 为了性能，我们获取本年度所有已生效的异动记录
    SELECT jsonb_agg(pc) INTO v_p_changes 
    FROM (
        SELECT change_type, effective_date 
        FROM public.personnel_change 
        WHERE approval_status = '已生效' 
          AND effective_date >= (year_val || '-01-01')::DATE 
          AND effective_date <= (year_val || '-12-31')::DATE
    ) pc;
    
    v_change_analysis := jsonb_build_object('raw_changes', COALESCE(v_p_changes, '[]'::jsonb));

    -- 组装结果
    result = jsonb_build_object(
        'org_summary', COALESCE(v_org_summary, '[]'::jsonb),
        'monthly_stats', COALESCE(v_monthly_stats, '[]'::jsonb),
        'dept_stats', COALESCE(v_dept_stats, '[]'::jsonb),
        'level_stats', COALESCE(v_level_stats, '{}'::jsonb),
        'talent_stats', COALESCE(v_talent_stats, '{}'::jsonb),
        'salary_analysis', v_salary_analysis,
        'change_analysis', v_change_analysis
    );
    
    RETURN result;
END;
$$;
