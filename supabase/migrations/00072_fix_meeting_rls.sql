-- Drop existing weak policies for meetings
DROP POLICY IF EXISTS "Users can view their accessible meeting archives" ON public.meeting_archive;
DROP POLICY IF EXISTS "Admins and HR can manage meeting archives" ON public.meeting_archive;

-- Helper function for meeting access (similar to salary access)
CREATE OR REPLACE FUNCTION public.check_meeting_access(target_company text, action_type text)
RETURNS boolean AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_role user_role;
    v_company text;
BEGIN
    IF v_user_id IS NULL THEN RETURN FALSE; END IF;

    SELECT role, company_name INTO v_role, v_company
    FROM public.profiles
    WHERE id = v_user_id;

    IF v_role IS NULL THEN RETURN FALSE; END IF;

    -- Admins and Group HR have full access
    IF v_role IN ('system_admin', 'group_hr_admin') THEN
        RETURN TRUE;
    END IF;

    -- Subsidiary HR
    IF v_role = 'company_hr_staff' THEN
        RETURN target_company = v_company;
    END IF;

    -- Department Head and Employee (Read only)
    IF v_role IN ('department_head', 'employee') THEN
        IF action_type = 'SELECT' THEN
            RETURN target_company = v_company;
        ELSE
            RETURN FALSE;
        END IF;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply meeting access policies
CREATE POLICY "meeting_archive_select_policy" ON public.meeting_archive
FOR SELECT TO authenticated USING (check_meeting_access(company_name, 'SELECT'));

CREATE POLICY "meeting_archive_insert_policy" ON public.meeting_archive
FOR INSERT TO authenticated WITH CHECK (check_meeting_access(company_name, 'INSERT'));

CREATE POLICY "meeting_archive_update_policy" ON public.meeting_archive
FOR UPDATE TO authenticated USING (check_meeting_access(company_name, 'UPDATE'));

CREATE POLICY "meeting_archive_delete_policy" ON public.meeting_archive
FOR DELETE TO authenticated USING (check_meeting_access(company_name, 'DELETE'));

-- Repeat for meeting_material and meeting_execution
-- These tables usually join with meeting_archive, but let's add direct policies for safety if they have company_name or link them
-- Let's check their columns first
