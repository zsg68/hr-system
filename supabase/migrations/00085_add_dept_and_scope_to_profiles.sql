-- Add department and data_scope to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS data_scope TEXT DEFAULT 'own';

-- Also update public_profiles view if it exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE viewname = 'public_profiles') THEN
        CREATE OR REPLACE VIEW public_profiles AS
        SELECT id, username, full_name, role, company_name, department, data_scope
        FROM profiles;
    END IF;
END $$;
