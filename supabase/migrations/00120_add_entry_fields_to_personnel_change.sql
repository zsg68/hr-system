ALTER TABLE personnel_change 
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS birth_date date,
ADD COLUMN IF NOT EXISTS political_status text,
ADD COLUMN IF NOT EXISTS native_place text,
ADD COLUMN IF NOT EXISTS education_level text,
ADD COLUMN IF NOT EXISTS study_mode text,
ADD COLUMN IF NOT EXISTS graduation_school text,
ADD COLUMN IF NOT EXISTS major text;