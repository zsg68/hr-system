-- Update company_basic_info
ALTER TABLE company_basic_info ADD COLUMN IF NOT EXISTS unified_social_credit_code text;
ALTER TABLE company_basic_info ADD COLUMN IF NOT EXISTS total_assets numeric;
ALTER TABLE company_basic_info ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- Update department_info
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS department_code text;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS department_level text;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS function_category text;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS head_position text;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS planned_mid_level_count integer DEFAULT 0;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS actual_mid_level_count integer DEFAULT 0;
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS status text DEFAULT '正常';
ALTER TABLE department_info ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- Update position_setup
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS position_code text;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS rank_order integer DEFAULT 0;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS position_category text;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS actual_on_job_count integer DEFAULT 0;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS vacancy_count integer DEFAULT 0;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS qualification_requirements text;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS professional_requirements text;
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS status text DEFAULT '启用';
ALTER TABLE position_setup ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
