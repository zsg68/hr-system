-- 1. 暂时禁用 profiles 表的 RLS 以消除递归风险
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- 2. 重新定义极其简单的 is_admin 函数
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role::text IN ('system_admin', 'group_hr_admin')
  );
$$;

-- 3. 重置字典表政策
DROP POLICY IF EXISTS "Select Category" ON dictionary_category;
DROP POLICY IF EXISTS "Manage Category" ON dictionary_category;
DROP POLICY IF EXISTS "Select Item" ON dictionary_item;
DROP POLICY IF EXISTS "Manage Item" ON dictionary_item;

-- 所有人可读
CREATE POLICY "Allow Select" ON dictionary_category FOR SELECT TO public USING (true);
CREATE POLICY "Allow Select" ON dictionary_item FOR SELECT TO public USING (true);

-- 仅管理员可写
CREATE POLICY "Allow Admin Manage" ON dictionary_category
FOR ALL TO authenticated
USING (is_admin());

CREATE POLICY "Allow Admin Manage" ON dictionary_item
FOR ALL TO authenticated
USING (is_admin());

-- 4. 确保权限授予
GRANT ALL ON TABLE dictionary_category TO authenticated;
GRANT ALL ON TABLE dictionary_item TO authenticated;
GRANT SELECT ON TABLE dictionary_category TO anon;
GRANT SELECT ON TABLE dictionary_item TO anon;
GRANT SELECT ON TABLE profiles TO authenticated, anon;
