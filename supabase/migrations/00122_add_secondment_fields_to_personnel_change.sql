ALTER TABLE personnel_change 
ADD COLUMN IF NOT EXISTS end_date date,
ADD COLUMN IF NOT EXISTS keep_original_position boolean DEFAULT true;