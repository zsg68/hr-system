CREATE OR REPLACE FUNCTION delete_all_personnel_data()
RETURNS void AS $$
BEGIN
    -- Delete all related records
    TRUNCATE TABLE 
        public.person, 
        public.education, 
        public.work_experience, 
        public.work_sub_experience, 
        public.annual_assessment, 
        public.professional_title, 
        public.registration_qualification, 
        public.vocational_qualification, 
        public.passport, 
        public.reward_punishment, 
        public.family_member, 
        public.parttime, 
        public.contract, 
        public.position_change, 
        public.entry_record, 
        public.dimission_record, 
        public.secondment_record, 
        public.salary_adjust, 
        public.probation_evaluation, 
        public.retirement_confirm,
        public.retirement_alert,
        public.salary_payment,
        public.filter_views,
        public.personnel_change
    RESTART IDENTITY CASCADE;

    -- Reset staffing quota counts
    UPDATE public.staffing_quota SET current_count = 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;