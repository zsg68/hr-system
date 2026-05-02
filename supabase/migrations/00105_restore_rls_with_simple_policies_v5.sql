-- 1. 重新启用 RLS
ALTER TABLE dictionary_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE dictionary_item ENABLE ROW LEVEL SECURITY;

-- 2. 清理旧政策
DROP POLICY IF EXISTS "Allow Select" ON dictionary_category;
DROP POLICY IF EXISTS "Allow Admin Manage" ON dictionary_category;
DROP POLICY IF EXISTS "Allow Select" ON dictionary_item;
DROP POLICY IF EXISTS "Allow Admin Manage" ON dictionary_item;
DROP POLICY IF EXISTS "Temp Allow Auth Category" ON dictionary_category;
DROP POLICY IF EXISTS "Temp Allow Auth Item" ON dictionary_item;

-- 3. 设置最简单的政策
-- 允许所有人读取
CREATE POLICY "Dictionary Category Read" ON dictionary_category FOR SELECT TO public USING (true);
CREATE POLICY "Dictionary Item Read" ON dictionary_item FOR SELECT TO public USING (true);

-- 允许所有已认证用户写入（为了确保用户能保存，先放宽到 authenticated）
-- 待验证成功后，我们再改回 is_admin() 限制
CREATE POLICY "Dictionary Category Write" ON dictionary_category FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Dictionary Item Write" ON dictionary_item FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 4. 确保权限
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE dictionary_category TO anon, authenticated;
GRANT ALL ON TABLE dictionary_item TO anon, authenticated;
