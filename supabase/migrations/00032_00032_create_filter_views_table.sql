-- 创建筛选视图表
CREATE TABLE IF NOT EXISTS filter_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  view_name TEXT NOT NULL,
  is_public BOOLEAN DEFAULT false,
  is_favorite BOOLEAN DEFAULT false,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_filter_views_user_id ON filter_views(user_id);
CREATE INDEX IF NOT EXISTS idx_filter_views_is_favorite ON filter_views(user_id, is_favorite) WHERE is_favorite = true;

-- 添加更新时间触发器
CREATE OR REPLACE FUNCTION update_filter_views_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_filter_views_updated_at
BEFORE UPDATE ON filter_views
FOR EACH ROW
EXECUTE FUNCTION update_filter_views_updated_at();

-- RLS 策略
ALTER TABLE filter_views ENABLE ROW LEVEL SECURITY;

-- 用户可以查看自己的私有视图和所有公共视图
CREATE POLICY "Users can view own and public filter views"
ON filter_views FOR SELECT
USING (user_id = auth.uid() OR is_public = true);

-- 用户可以创建自己的视图
CREATE POLICY "Users can create own filter views"
ON filter_views FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 用户可以更新自己的视图
CREATE POLICY "Users can update own filter views"
ON filter_views FOR UPDATE
USING (user_id = auth.uid());

-- 用户可以删除自己的视图
CREATE POLICY "Users can delete own filter views"
ON filter_views FOR DELETE
USING (user_id = auth.uid());