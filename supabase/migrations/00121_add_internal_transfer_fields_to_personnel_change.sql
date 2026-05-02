ALTER TABLE personnel_change 
ADD COLUMN IF NOT EXISTS is_salary_changed boolean DEFAULT false;