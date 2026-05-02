CREATE OR REPLACE FUNCTION get_org_counts(p_company_name TEXT DEFAULT NULL)
RETURNS TABLE (name TEXT, person_count BIGINT) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    CASE 
      WHEN p_company_name IS NULL THEN COALESCE(company_name, '集团总部')
      ELSE COALESCE(department, '未知部门')
    END as name,
    COUNT(*) as person_count
  FROM public.person
  WHERE person_status = '在职' 
    AND deleted_at IS NULL
    AND (p_company_name IS NULL OR company_name = p_company_name)
  GROUP BY 1;
$$;
