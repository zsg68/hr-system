-- Create roster_column_template table for saving custom column configurations
CREATE TABLE IF NOT EXISTS roster_column_template (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roster_type text NOT NULL,
  template_name text NOT NULL,
  column_order text[] NOT NULL,
  enabled_column_ids text[] NOT NULL,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, roster_type, template_name)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_roster_column_template_user_type ON roster_column_template(user_id, roster_type);

-- Enable RLS
ALTER TABLE roster_column_template ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view their own templates') THEN
        CREATE POLICY "Users can view their own templates" ON roster_column_template FOR SELECT TO authenticated USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert their own templates') THEN
        CREATE POLICY "Users can insert their own templates" ON roster_column_template FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their own templates') THEN
        CREATE POLICY "Users can update their own templates" ON roster_column_template FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete their own templates') THEN
        CREATE POLICY "Users can delete their own templates" ON roster_column_template FOR DELETE TO authenticated USING (auth.uid() = user_id);
    END IF;
END $$;
