CREATE OR REPLACE FUNCTION get_work_years_distribution(year_val INT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
    current_month INT;
    now_date DATE := CURRENT_DATE;
BEGIN
    IF year_val = extract(year from now_date) THEN
        current_month := extract(month from now_date);
    ELSE
        current_month := 12;
    END IF;

    WITH months_on_job AS (
        SELECT 
            CASE 
                WHEN extract(year from group_join_date) < year_val THEN current_month
                WHEN extract(year from group_join_date) = year_val THEN 
                    LEAST(current_month, current_month - extract(month from group_join_date) + 1)
                ELSE 0
            END as months
        FROM person
        WHERE deleted_at IS NULL AND group_join_date IS NOT NULL
    ),
    capped_months AS (
        SELECT 
            CASE 
                WHEN months < 0 THEN 0
                WHEN months > 12 THEN 12
                ELSE months::INT
            END as m
        FROM months_on_job
    ),
    all_possible_months AS (
        SELECT generate_series(0, 12) as m
    )
    SELECT jsonb_agg(
        jsonb_build_object(
            'months', am.m,
            'count', COALESCE(cm.count, 0)
        ) ORDER BY am.m
    ) INTO result
    FROM all_possible_months am
    LEFT JOIN (
        SELECT m, count(*) as count FROM capped_months GROUP BY 1
    ) cm ON cm.m = am.m;

    RETURN result;
END;
$$;
