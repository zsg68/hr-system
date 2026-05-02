CREATE OR REPLACE FUNCTION can_access_org_data(uid uuid, data_company text, data_department text)
RETURNS boolean AS $$
DECLARE
    u_role text;
    u_company text;
    u_department text;
    u_scope text;
BEGIN
    SELECT role::text, company_name, department, data_scope 
    INTO u_role, u_company, u_department, u_scope 
    FROM profiles WHERE id = uid;

    -- Admins have full access
    IF u_role IN ('system_admin', 'group_hr_admin') THEN
        RETURN TRUE;
    END IF;

    -- Sub-company HR Staff
    IF u_role = 'company_hr_staff' THEN
        IF u_scope = 'all' THEN
            RETURN TRUE;
        ELSIF u_scope = 'sub' OR u_scope = 'own' THEN
            RETURN data_company = u_company;
        END IF;
    END IF;

    -- Department Head
    IF u_role = 'department_head' THEN
        -- If data_department is null, we might allow viewing company-wide data depending on requirements.
        -- But for strict department data, check both.
        RETURN data_company = u_company AND (data_department IS NULL OR data_department = u_department);
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
