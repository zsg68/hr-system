-- 创建用户配置表
CREATE TABLE IF NOT EXISTS public.user_config (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    nav_collapsed BOOLEAN DEFAULT FALSE,
    nav_order JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 启用 RLS
ALTER TABLE public.user_config ENABLE ROW LEVEL SECURITY;

-- 创建策略
CREATE POLICY "Users can view their own config" ON public.user_config
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own config" ON public.user_config
    FOR ALL TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_config_updated_at
BEFORE UPDATE ON public.user_config
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();