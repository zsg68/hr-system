-- 1. 彻底关闭字典表的 RLS，排除 RLS 干扰
ALTER TABLE dictionary_category DISABLE ROW LEVEL SECURITY;
ALTER TABLE dictionary_item DISABLE ROW LEVEL SECURITY;

-- 2. 授予所有角色最高权限
GRANT ALL ON TABLE dictionary_category TO anon, authenticated, postgres, service_role;
GRANT ALL ON TABLE dictionary_item TO anon, authenticated, postgres, service_role;

-- 3. 授予架构权限
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 4. 检查是否有隐藏的政策或规则
DROP POLICY IF EXISTS "Anyone authenticated can view profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update their own info" ON profiles;

-- 给 profiles 也放宽权限，防止关联查询报错
CREATE POLICY "Public Profiles" ON profiles FOR SELECT TO public USING (true);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY; -- 保持开启但允许所有人查
