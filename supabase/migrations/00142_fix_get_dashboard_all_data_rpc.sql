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
    v_salary_total_employees BIGINT := 0;
    v_salary_avg_months NUMERIC := 0;
    v_sum_months BIGINT := 0;
    v_item JSONB;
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

    -- 6. 薪酬分析
    v_salary_distribution := get_work_years_distribution(year_val);
    
    -- 从 JSONB 数组中提取统计信息
    FOR v_item IN SELECT * FROM jsonb_array_elements(v_salary_distribution) LOOP
        v_salary_total_employees := v_salary_total_employees + (v_item->>'count')::BIGINT;
        v_sum_months := v_sum_months + (v_item->>'months')::BIGINT * (v_item->>'count')::BIGINT;
    END LOOP;

    IF v_salary_total_employees > 0 THEN
        v_salary_avg_months := (v_sum_months::NUMERIC / v_salary_total_employees)::NUMERIC(10,1);
    END IF;
    
    v_salary_analysis := jsonb_build_object(
        'totalEmployees', v_salary_total_employees,
        'monthDistribution', COALESCE(v_salary_distribution, '[]'::jsonb),
        'averageMonths', v_salary_avg_months
    );

    -- 7. 异动分析
    SELECT jsonb_agg(pc) INTO v_change_analysis
    FROM (
        SELECT 
            COALESCE(jsonb_agg(t), '[]'::jsonb) as raw_changes
        FROM (
            SELECT change_type, effective_date 
            FROM public.personnel_change 
            WHERE approval_status = '已生效' 
              AND effective_date >= (year_val || '-01-01')::DATE 
              AND effective_date <= (year_val || '-12-31')::DATE
        ) t
    ) pc_final;
    
    -- 修正 v_change_analysis 的结构以匹配前端预期
    v_change_analysis := jsonb_build_object(
        'raw_changes', 
        (SELECT COALESCE(jsonb_agg(t), '[]'::jsonb) 
         FROM (
            SELECT change_type, effective_date 
            FROM public.personnel_change 
            WHERE approval_status = '已生效' 
              AND effective_date >= (year_val || '-01-01')::DATE 
              AND effective_date <= (year_val || '-12-31')::DATE
         ) t)
    );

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
