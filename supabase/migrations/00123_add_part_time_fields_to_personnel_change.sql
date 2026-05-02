ALTER TABLE personnel_change 
ADD COLUMN IF NOT EXISTS is_extra_compensation boolean DEFAULT false;