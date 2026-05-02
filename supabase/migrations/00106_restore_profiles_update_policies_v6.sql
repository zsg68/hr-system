-- 管理员可以更新所有用户
CREATE POLICY "Admins can update profiles" ON profiles
FOR UPDATE TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- 用户可以更新自己的基础信息 (使用 SECURITY DEFINER 函数规避递归)
CREATE POLICY "Users can update their own info" ON profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND 
  role = public.get_user_role(auth.uid())
);
