ALTER TABLE personnel_change 
ADD COLUMN IF NOT EXISTS work_months_current_year integer,
ADD COLUMN IF NOT EXISTS person_nature text,
ADD COLUMN IF NOT EXISTS dimission_type text,
ADD COLUMN IF NOT EXISTS dimission_reason_detail text,
ADD COLUMN IF NOT EXISTS applicant text;
