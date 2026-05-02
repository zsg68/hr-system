-- Unified check function for company hierarchy
CREATE OR REPLACE FUNCTION is_company_in_hierarchy(user_company TEXT, target_company TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    sub_companies TEXT[];
BEGIN
    sub_companies := get_subordinate_company_names(user_company);
    RETURN target_company = ANY(sub_companies);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update can_access_person
CREATE OR REPLACE FUNCTION can_access_person(uid uuid, p_company_name text, p_department text, p_id_card text)
RETURNS boolean AS $$
DECLARE
    u_role text;
    u_company text;
    u_department text;
    u_scope text;
    u_username text;
BEGIN
    SELECT role::text, company_name, department, data_scope, username 
    INTO u_role, u_company, u_department, u_scope, u_username 
    FROM profiles WHERE id = uid;

    -- Admins have full access
    IF u_role IN ('system_admin', 'group_hr_admin') THEN
        RETURN TRUE;
    END IF;

    -- Sub-company HR Staff (Now supports hierarchy)
    IF u_role = 'company_hr_staff' THEN
        IF u_scope = 'all' THEN
            RETURN TRUE;
        ELSIF u_scope = 'sub' OR u_scope = 'own' THEN
            RETURN is_company_in_hierarchy(u_company, p_company_name);
        END IF;
    END IF;

    -- Department Head
    IF u_role = 'department_head' THEN
        RETURN p_company_name = u_company AND p_department = u_department;
    END IF;

    -- Employee (can only see themselves)
    IF u_role = 'employee' THEN
        RETURN p_id_card = u_username;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update can_access_meeting
CREATE OR REPLACE FUNCTION can_access_meeting(p_company_name text)
RETURNS boolean AS $$
DECLARE
  v_user_role TEXT;
  v_user_company TEXT;
BEGIN
  SELECT role, company_name INTO v_user_role, v_user_company FROM profiles WHERE id = auth.uid();
  
  IF v_user_role IN ('system_admin', 'group_hr_admin') THEN
    RETURN TRUE;
  ELSIF v_user_role = 'company_hr_staff' THEN
    RETURN is_company_in_hierarchy(v_user_company, p_company_name);
  ELSE
    RETURN FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update can_access_org_data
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
            RETURN is_company_in_hierarchy(u_company, data_company);
        END IF;
    END IF;

    -- Department Head
    IF u_role = 'department_head' THEN
        RETURN data_company = u_company AND (data_department IS NULL OR data_department = u_department);
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
