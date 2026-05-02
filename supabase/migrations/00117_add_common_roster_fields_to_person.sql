-- Add missing fields for the "Common" roster to the person table
ALTER TABLE person ADD COLUMN IF NOT EXISTS residence_street text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS residence_community text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS virtual_phone text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS major_match text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS position_category text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS secondment_status text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS previous_employer text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS first_position_in_group text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS highest_education text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS retirement_years numeric;
ALTER TABLE person ADD COLUMN IF NOT EXISTS retirement_age numeric;

-- Also add sub-fields for full-time and in-service education if they aren't explicitly split enough
ALTER TABLE person ADD COLUMN IF NOT EXISTS full_time_start_date date;
ALTER TABLE person ADD COLUMN IF NOT EXISTS full_time_end_date date;
ALTER TABLE person ADD COLUMN IF NOT EXISTS part_time_start_date date;
ALTER TABLE person ADD COLUMN IF NOT EXISTS part_time_end_date date;

-- Add Qualification fields
ALTER TABLE person ADD COLUMN IF NOT EXISTS professional_technical_title text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS professional_technical_time date;
ALTER TABLE person ADD COLUMN IF NOT EXISTS professional_technical_major text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS registration_qualification text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS vocational_qualification text;

-- Add remark if not exists
ALTER TABLE person ADD COLUMN IF NOT EXISTS remark text;
