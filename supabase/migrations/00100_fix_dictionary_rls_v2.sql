-- 1. 清理现有政策
DROP POLICY IF EXISTS "Dictionary Categories are viewable by everyone" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary categories are viewable by everyone" ON dictionary_category;
DROP POLICY IF EXISTS "Admins can manage dictionary categories" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary Items are viewable by everyone" ON dictionary_item;
DROP POLICY IF EXISTS "Admins can manage dictionary items" ON dictionary_item;

-- 2. 重建 is_admin 函数，确保极其简单且安全
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role IN ('system_admin', 'group_hr_admin')
  );
$$;

-- 3. 为字典分类表设置极其宽松的政策（为了测试）
-- 允许所有人查看
CREATE POLICY "Dictionary Category Select" ON dictionary_category
FOR SELECT TO anon, authenticated
USING (true);

-- 允许管理员操作
CREATE POLICY "Dictionary Category Admin" ON dictionary_category
FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- 4. 为字典项表设置极其宽松的政策
-- 允许所有人查看
CREATE POLICY "Dictionary Item Select" ON dictionary_item
FOR SELECT TO anon, authenticated
USING (true);

-- 允许管理员操作
CREATE POLICY "Dictionary Item Admin" ON dictionary_item
FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- 5. 确保表权限正确（虽然通常是正确的）
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE dictionary_category TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE dictionary_item TO authenticated;
GRANT SELECT ON TABLE dictionary_category TO anon;
GRANT SELECT ON TABLE dictionary_item TO anon;

-- 6. 检查 profiles 表的政策，确保没有导致 is_admin 失败
-- 之前已经优化过了，确保它现在能工作
-- 确保 is_admin 函数可以访问 profiles 表
GRANT SELECT ON TABLE profiles TO authenticated, anon;
-- 注意：is_admin 是 SECURITY DEFINER，所以它应该已经可以访问了。
