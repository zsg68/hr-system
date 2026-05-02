-- Add new columns
ALTER TABLE org_dept_overview ADD COLUMN legal_representative text;
ALTER TABLE org_dept_overview ADD COLUMN registered_capital text;
ALTER TABLE org_dept_overview ADD COLUMN main_business text;

-- Rename duties to business_scope
ALTER TABLE org_dept_overview RENAME COLUMN duties TO business_scope;
