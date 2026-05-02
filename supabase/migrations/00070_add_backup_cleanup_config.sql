-- Create system_config table if not exists
CREATE TABLE IF NOT EXISTS public.system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert initial backup cleanup config
INSERT INTO public.system_config (key, value, description)
VALUES (
    'backup_cleanup_settings',
    '{
        "enabled": false,
        "retention_days": 180,
        "execution_time": "02:00",
        "frequency": "daily",
        "backup_bucket": "backups"
    }'::jsonb,
    '备份文件自动清理配置'
) ON CONFLICT (key) DO NOTHING;

-- RLS for system_config
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage system_config" ON public.system_config
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

-- Function to handle updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_system_config_updated_at
    BEFORE UPDATE ON public.system_config
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();
