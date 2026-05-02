-- Drop existing weak policies
DROP POLICY IF EXISTS "Users can view materials of accessible meetings" ON public.meeting_material;
DROP POLICY IF EXISTS "Admins and HR can manage materials" ON public.meeting_material;
DROP POLICY IF EXISTS "Users can view execution tracking of accessible meetings" ON public.meeting_execution;
DROP POLICY IF EXISTS "Admins and HR can manage execution tracking" ON public.meeting_execution;

-- Policies for meeting_material
CREATE POLICY "meeting_material_select_policy" ON public.meeting_material
FOR SELECT TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.meeting_archive
        WHERE meeting_archive.id = meeting_material.archive_id
        AND check_meeting_access(meeting_archive.company_name, 'SELECT')
    )
);

CREATE POLICY "meeting_material_all_policy" ON public.meeting_material
FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.meeting_archive
        WHERE meeting_archive.id = meeting_material.archive_id
        AND check_meeting_access(meeting_archive.company_name, 'UPDATE')
    )
);

-- Policies for meeting_execution
CREATE POLICY "meeting_execution_select_policy" ON public.meeting_execution
FOR SELECT TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.meeting_archive
        WHERE meeting_archive.id = meeting_execution.archive_id
        AND check_meeting_access(meeting_archive.company_name, 'SELECT')
    )
);

CREATE POLICY "meeting_execution_all_policy" ON public.meeting_execution
FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.meeting_archive
        WHERE meeting_archive.id = meeting_execution.archive_id
        AND check_meeting_access(meeting_archive.company_name, 'UPDATE')
    )
);
