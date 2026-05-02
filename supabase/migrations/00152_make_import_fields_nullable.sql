-- Education
ALTER TABLE education ALTER COLUMN education_type DROP NOT NULL;
ALTER TABLE education ALTER COLUMN school DROP NOT NULL;
ALTER TABLE education ALTER COLUMN major DROP NOT NULL;
ALTER TABLE education ALTER COLUMN education_level DROP NOT NULL;
ALTER TABLE education ALTER COLUMN start_date DROP NOT NULL;
ALTER TABLE education ALTER COLUMN end_date DROP NOT NULL;

-- Work Experience
ALTER TABLE work_experience ALTER COLUMN start_date DROP NOT NULL;
ALTER TABLE work_experience ALTER COLUMN company DROP NOT NULL;
ALTER TABLE work_experience ALTER COLUMN position DROP NOT NULL;

-- Family Member
ALTER TABLE family_member ALTER COLUMN relationship DROP NOT NULL;

-- Certificate Qualification
ALTER TABLE certificate_qualification ALTER COLUMN category DROP NOT NULL;
ALTER TABLE certificate_qualification ALTER COLUMN name DROP NOT NULL;

-- Professional Title (if it exists separate from certificate_qualification)
-- It seems certificate_qualification is a unified table now based on types.ts
-- But let's check professional_title table too since it was in the list
DO $$ 
BEGIN 
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'professional_title') THEN
        ALTER TABLE professional_title ALTER COLUMN title_level DROP NOT NULL;
        ALTER TABLE professional_title ALTER COLUMN title_name DROP NOT NULL;
        ALTER TABLE professional_title ALTER COLUMN major DROP NOT NULL;
        ALTER TABLE professional_title ALTER COLUMN obtain_date DROP NOT NULL;
    END IF;
END $$;

-- Registration Qualification
DO $$ 
BEGIN 
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'registration_qualification') THEN
        ALTER TABLE registration_qualification ALTER COLUMN certificate_name DROP NOT NULL;
        ALTER TABLE registration_qualification ALTER COLUMN major DROP NOT NULL;
        ALTER TABLE registration_qualification ALTER COLUMN obtain_date DROP NOT NULL;
    END IF;
END $$;

-- Vocational Qualification
DO $$ 
BEGIN 
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'vocational_qualification') THEN
        ALTER TABLE vocational_qualification ALTER COLUMN certificate_name DROP NOT NULL;
        ALTER TABLE vocational_qualification ALTER COLUMN obtain_date DROP NOT NULL;
    END IF;
END $$;

-- Passport
ALTER TABLE passport ALTER COLUMN document_name DROP NOT NULL;
ALTER TABLE passport ALTER COLUMN document_number DROP NOT NULL;
ALTER TABLE passport ALTER COLUMN valid_from DROP NOT NULL;
ALTER TABLE passport ALTER COLUMN valid_to DROP NOT NULL;

-- Parttime
ALTER TABLE parttime ALTER COLUMN current_company_position DROP NOT NULL;
ALTER TABLE parttime ALTER COLUMN parttime_company DROP NOT NULL;
ALTER TABLE parttime ALTER COLUMN unit_type DROP NOT NULL;
ALTER TABLE parttime ALTER COLUMN parttime_position DROP NOT NULL;
ALTER TABLE parttime ALTER COLUMN parttime_date DROP NOT NULL;
ALTER TABLE parttime ALTER COLUMN is_approved DROP NOT NULL;

-- Position Change
ALTER TABLE position_change ALTER COLUMN change_type DROP NOT NULL;
ALTER TABLE position_change ALTER COLUMN from_department DROP NOT NULL;
ALTER TABLE position_change ALTER COLUMN from_position DROP NOT NULL;
ALTER TABLE position_change ALTER COLUMN to_department DROP NOT NULL;
ALTER TABLE position_change ALTER COLUMN to_position DROP NOT NULL;
ALTER TABLE position_change ALTER COLUMN change_date DROP NOT NULL;

-- Contract
ALTER TABLE contract ALTER COLUMN contract_type DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN contract_number DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN start_date DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN end_date DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN contract_period DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN contract_company DROP NOT NULL;
ALTER TABLE contract ALTER COLUMN contract_status DROP NOT NULL;

-- Annual Assessment
ALTER TABLE annual_assessment ALTER COLUMN assessment_year DROP NOT NULL;
ALTER TABLE annual_assessment ALTER COLUMN assessment_result DROP NOT NULL;

-- Reward Punishment
ALTER TABLE reward_punishment ALTER COLUMN rp_date DROP NOT NULL;
ALTER TABLE reward_punishment ALTER COLUMN rp_item DROP NOT NULL;
ALTER TABLE reward_punishment ALTER COLUMN rp_type DROP NOT NULL;
