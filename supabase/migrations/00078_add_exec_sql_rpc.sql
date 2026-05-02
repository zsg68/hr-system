CREATE OR REPLACE FUNCTION exec_sql(query text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result json;
BEGIN
    EXECUTE query INTO result;
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        -- Return a JSON with the error message
        RETURN json_build_object('error', SQLERRM);
END;
$$;
