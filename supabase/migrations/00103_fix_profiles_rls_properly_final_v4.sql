-- 1. 重新启用 profiles 的 RLS，但使用一个极其简单的非递归策略
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "管理员可以查看所有用户" ON profiles;
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON profiles;
DROP POLICY IF EXISTS "管理员可以更新所有用户" ON profiles;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON profiles;
DROP POLICY IF EXISTS "用户可以查看所有用户" ON profiles;

-- 全体已认证用户可查看所有用户信息 (非递归)
CREATE POLICY "Anyone authenticated can view profiles" ON profiles
FOR SELECT TO authenticated
USING (true);

-- 管理员可以更新所有用户
CREATE POLICY "Admins can update profiles" ON profiles
FOR UPDATE TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- 用户可以更新自己的基础信息 (非递归)
-- 注意：这里使用 get_user_role() 函数，它也是 SECURITY DEFINER，可以绕过 RLS 检查 role 是否被篡改
CREATE POLICY "Users can update their own info" ON profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND 
  role = public.get_user_role(auth.uid())
);
