-- Helper functions for RBAC
CREATE OR REPLACE FUNCTION get_user_department(uid uuid)
RETURNS text AS $$
  SELECT department FROM profiles WHERE id = uid;
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_data_scope(uid uuid)
RETURNS text AS $$
  SELECT data_scope FROM profiles WHERE id = uid;
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_username(uid uuid)
RETURNS text AS $$
  SELECT username FROM profiles WHERE id = uid;
$$ LANGUAGE sql SECURITY DEFINER;

-- Re-create has_role for better readability
CREATE OR REPLACE FUNCTION has_role(uid uuid, role_name text)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = uid AND p.role::text = role_name
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Master function to check if a user can access a person record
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

    -- Sub-company HR Staff
    IF u_role = 'company_hr_staff' THEN
        IF u_scope = 'all' THEN
            RETURN TRUE;
        ELSIF u_scope = 'sub' OR u_scope = 'own' THEN
            -- Currently we only implement exact company name match as no hierarchy table exists
            RETURN p_company_name = u_company;
        END IF;
    END IF;

    -- Department Head
    IF u_role = 'department_head' THEN
        RETURN p_company_name = u_company AND p_department = u_department;
    END IF;

    -- Employee (can only see themselves)
    IF u_role = 'employee' THEN
        -- Person record must match user's username (which is set to id_card upon registration)
        RETURN p_id_card = u_username;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
