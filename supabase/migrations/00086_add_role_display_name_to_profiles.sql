ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_display_name TEXT;

DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE viewname = 'public_profiles') THEN
        CREATE OR REPLACE VIEW public_profiles AS
        SELECT id, username, full_name, role, company_name, department, data_scope, role_display_name
        FROM profiles;
    END IF;
END $$;
