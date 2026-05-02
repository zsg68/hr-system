CREATE OR REPLACE FUNCTION public.calculate_person_completeness(p_record record)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
DECLARE
    score NUMERIC := 0;
BEGIN
    -- Mandatory (7 fields, 5pts each = 35 total)
    IF p_record.name IS NOT NULL AND p_record.name <> '' THEN score := score + 5; END IF;
    IF p_record.id_card IS NOT NULL AND p_record.id_card <> '' THEN score := score + 5; END IF;
    IF p_record.gender IS NOT NULL AND p_record.gender <> '' THEN score := score + 5; END IF;
    IF p_record.birth_date IS NOT NULL THEN score := score + 5; END IF;
    IF p_record.company_name IS NOT NULL AND p_record.company_name <> '' THEN score := score + 5; END IF;
    IF p_record.department IS NOT NULL AND p_record.department <> '' THEN score := score + 5; END IF;
    IF p_record.person_status IS NOT NULL AND p_record.person_status <> '' THEN score := score + 5; END IF;

    -- Key Optional (10 fields, 4pts each = 40 total)
    IF p_record.mobile_phone IS NOT NULL AND p_record.mobile_phone <> '' THEN score := score + 4; END IF;
    IF p_record.political_status IS NOT NULL AND p_record.political_status <> '' THEN score := score + 4; END IF;
    IF p_record.highest_education IS NOT NULL AND p_record.highest_education <> '' THEN score := score + 4; END IF;
    IF p_record.email IS NOT NULL AND p_record.email <> '' THEN score := score + 4; END IF;
    IF p_record.household_address IS NOT NULL AND p_record.household_address <> '' THEN score := score + 4; END IF;
    IF p_record.residence_address IS NOT NULL AND p_record.residence_address <> '' THEN score := score + 4; END IF;
    IF p_record.emergency_contact IS NOT NULL AND p_record.emergency_contact <> '' THEN score := score + 4; END IF;
    IF p_record.emergency_phone IS NOT NULL AND p_record.emergency_phone <> '' THEN score := score + 4; END IF;
    IF p_record.photo_url IS NOT NULL AND p_record.photo_url <> '' THEN score := score + 4; END IF;
    IF p_record.professional_technical_position IS NOT NULL AND p_record.professional_technical_position <> '' THEN score := score + 4; END IF;

    -- Other Optional (10 fields, 2.5pts each = 25 total)
    IF p_record.ethnicity IS NOT NULL AND p_record.ethnicity <> '' THEN score := score + 2.5; END IF;
    IF p_record.native_place IS NOT NULL AND p_record.native_place <> '' THEN score := score + 2.5; END IF;
    IF p_record.identity_type IS NOT NULL AND p_record.identity_type <> '' THEN score := score + 2.5; END IF;
    IF p_record.current_position IS NOT NULL AND p_record.current_position <> '' THEN score := score + 2.5; END IF;
    IF p_record.current_level IS NOT NULL AND p_record.current_level <> '' THEN score := score + 2.5; END IF;
    IF p_record.current_position_date IS NOT NULL THEN score := score + 2.5; END IF;
    IF p_record.same_level_date IS NOT NULL THEN score := score + 2.5; END IF;
    IF p_record.work_start_date IS NOT NULL THEN score := score + 2.5; END IF;
    IF p_record.group_join_date IS NOT NULL THEN score := score + 2.5; END IF;
    IF p_record.salary_bank_card IS NOT NULL AND p_record.salary_bank_card <> '' THEN score := score + 2.5; END IF;

    RETURN LEAST(ROUND(score)::INTEGER, 100);
END;
$function$;