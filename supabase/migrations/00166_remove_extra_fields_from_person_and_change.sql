-- 从 person 表中移除教育相关字段
ALTER TABLE person DROP COLUMN IF EXISTS highest_education;
ALTER TABLE person DROP COLUMN IF EXISTS study_mode;
ALTER TABLE person DROP COLUMN IF EXISTS graduation_school;
ALTER TABLE person DROP COLUMN IF EXISTS major;

-- 从 personnel_change 表中移除教育相关字段
ALTER TABLE personnel_change DROP COLUMN IF EXISTS education_level;
ALTER TABLE personnel_change DROP COLUMN IF EXISTS study_mode;
ALTER TABLE personnel_change DROP COLUMN IF EXISTS graduation_school;
ALTER TABLE personnel_change DROP COLUMN IF EXISTS major;
