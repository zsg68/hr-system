ALTER TABLE person 
DROP COLUMN IF EXISTS is_only_child,
DROP COLUMN IF EXISTS latest_contract_end_date,
DROP COLUMN IF EXISTS full_time_education,
DROP COLUMN IF EXISTS full_time_degree,
DROP COLUMN IF EXISTS full_time_school_major,
DROP COLUMN IF EXISTS full_time_start_date,
DROP COLUMN IF EXISTS full_time_end_date,
DROP COLUMN IF EXISTS part_time_education,
DROP COLUMN IF EXISTS part_time_degree,
DROP COLUMN IF EXISTS part_time_school_major,
DROP COLUMN IF EXISTS part_time_start_date,
DROP COLUMN IF EXISTS part_time_end_date;
