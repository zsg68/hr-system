-- Add org and dept columns to job_description
ALTER TABLE job_description 
ADD COLUMN IF NOT EXISTS org_name TEXT,
ADD COLUMN IF NOT EXISTS dept_name TEXT;

-- Update existing records if possible (though they might not have this info yet)
-- For now, we allow them to be null initially if they exist, but we should make them not null for new records
-- Actually, the requirement says "must and only can associate with one valid unit and department"

-- Remove old unique constraint if it exists on just position_name
ALTER TABLE job_description DROP CONSTRAINT IF EXISTS job_description_position_name_key;

-- Add new unique constraint
ALTER TABLE job_description ADD CONSTRAINT job_description_identity_key UNIQUE (position_name, org_name, dept_name);

-- Create history table
CREATE TABLE IF NOT EXISTS job_change_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES job_description(id) ON DELETE CASCADE,
    change_type TEXT NOT NULL, -- 'create', 'update', 'delete', 'reassign'
    operator_id UUID,
    operator_name TEXT,
    old_data JSONB,
    new_data JSONB,
    change_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for history
ALTER TABLE job_change_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read history" ON job_change_history FOR SELECT TO authenticated USING (true);

-- Function to log changes
CREATE OR REPLACE FUNCTION log_job_change()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO job_change_history (job_id, change_type, new_data)
        VALUES (NEW.id, 'create', row_to_json(NEW)::jsonb);
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO job_change_history (job_id, change_type, old_data, new_data)
        VALUES (NEW.id, 'update', row_to_json(OLD)::jsonb, row_to_json(NEW)::jsonb);
    ELSIF (TG_OP = 'DELETE') THEN
        INSERT INTO job_change_history (job_id, change_type, old_data)
        VALUES (OLD.id, 'delete', row_to_json(OLD)::jsonb);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS tr_log_job_change ON job_description;
CREATE TRIGGER tr_log_job_change
AFTER INSERT OR UPDATE OR DELETE ON job_description
FOR EACH ROW EXECUTE FUNCTION log_job_change();
