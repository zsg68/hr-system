CREATE TABLE IF NOT EXISTS leave_summary (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    annual_leave_taken FLOAT DEFAULT 0,
    annual_leave_remaining FLOAT DEFAULT 0,
    sick_leave_days FLOAT DEFAULT 0,
    personal_leave_days FLOAT DEFAULT 0,
    late_count INTEGER DEFAULT 0,
    early_leave_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(person_id, year)
);

-- Enable RLS
ALTER TABLE leave_summary ENABLE ROW LEVEL SECURITY;

-- Add policies
CREATE POLICY "Enable read access for authenticated users" ON leave_summary
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users" ON leave_summary
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON leave_summary
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Enable delete for authenticated users" ON leave_summary
    FOR DELETE TO authenticated USING (true);
