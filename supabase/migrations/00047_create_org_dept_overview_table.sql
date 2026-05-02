CREATE TABLE org_dept_overview (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  org_name text NOT NULL,
  dept_name text, -- NULL means organization overview
  establishment_date date,
  leader_name text,
  contact_info text,
  office_location text,
  duties text,
  introduction text,
  past_leaders jsonb DEFAULT '[]',
  historical_data jsonb DEFAULT '[]',
  honors jsonb DEFAULT '[]',
  attachments jsonb DEFAULT '[]',
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  UNIQUE (org_name, dept_name)
);

-- Policy to allow anyone to read/write for now
ALTER TABLE org_dept_overview ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Read/Write Access" ON org_dept_overview FOR ALL USING (true);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_org_dept_overview_updated_at
BEFORE UPDATE ON org_dept_overview
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
