CREATE TABLE IF NOT EXISTS leave_clearance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_name TEXT NOT NULL,
    department TEXT,
    leave_type TEXT NOT NULL,
    status TEXT NOT NULL,
    period TEXT NOT NULL,
    duration_hours NUMERIC NOT NULL,
    reason TEXT,
    is_cleared BOOLEAN DEFAULT FALSE,
    owner_id UUID DEFAULT auth.uid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

ALTER TABLE leave_clearance ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read leave_clearance') THEN
        CREATE POLICY "Allow authenticated users to read leave_clearance" 
        ON leave_clearance FOR SELECT TO authenticated USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert leave_clearance') THEN
        CREATE POLICY "Allow authenticated users to insert leave_clearance" 
        ON leave_clearance FOR INSERT TO authenticated WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to update leave_clearance') THEN
        CREATE POLICY "Allow authenticated users to update leave_clearance" 
        ON leave_clearance FOR UPDATE TO authenticated USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to delete leave_clearance') THEN
        CREATE POLICY "Allow authenticated users to delete leave_clearance" 
        ON leave_clearance FOR DELETE TO authenticated USING (true);
    END IF;
END $$;
