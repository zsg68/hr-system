-- 1. 完善 is_admin 函数，设置 search_path 并确保其安全性
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public
AS $function$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM profiles
        WHERE id = auth.uid()
        AND role IN ('system_admin', 'group_hr_admin')
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin(uid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = uid AND p.role IN ('system_admin', 'group_hr_admin')
  );
END;
$function$;

-- 2. 优化 profiles 表的 RLS 策略，避免递归调用
DROP POLICY IF EXISTS "管理员可以查看所有用户" ON profiles;
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON profiles;
DROP POLICY IF EXISTS "管理员可以更新所有用户" ON profiles;
DROP POLICY IF EXISTS "用户可以更新自己的信息（除角色外）" ON profiles;

-- 允许用户查看自己的资料
CREATE POLICY "用户可以查看自己的信息" ON profiles 
FOR SELECT TO authenticated 
USING (auth.uid() = id);

-- 允许管理员查看所有资料 (直接在 USING 中调用 SECURITY DEFINER 函数，该函数内部查询绕过 RLS，不会造成递归)
CREATE POLICY "管理员可以查看所有用户" ON profiles 
FOR SELECT TO authenticated 
USING (is_admin());

-- 允许用户更新自己的非角色信息
CREATE POLICY "用户可以更新自己的信息" ON profiles 
FOR UPDATE TO authenticated 
USING (auth.uid() = id)
WITH CHECK (
    -- 确保角色不被修改，或者即使修改也是改为原来的角色
    -- 使用子查询绕过递归，由于函数是 SECURITY DEFINER，它是安全的
    role = (SELECT role FROM profiles WHERE id = auth.uid())
);

-- 允许管理员更新所有资料
CREATE POLICY "管理员可以更新所有用户" ON profiles 
FOR UPDATE TO authenticated 
USING (is_admin());

-- 3. 确保字典表的 RLS 策略正确
-- 字典分类表
ALTER TABLE dictionary_category ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Dictionary categories are viewable by everyone" ON dictionary_category;
DROP POLICY IF EXISTS "Admins can manage dictionary categories" ON dictionary_category;

CREATE POLICY "Dictionary categories are viewable by everyone" ON dictionary_category
FOR SELECT TO public
USING (true);

CREATE POLICY "Admins can manage dictionary categories" ON dictionary_category
FOR ALL TO authenticated
USING (is_admin());

-- 字典项表
ALTER TABLE dictionary_item ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Dictionary Items are viewable by everyone" ON dictionary_item;
DROP POLICY IF EXISTS "Admins can manage dictionary items" ON dictionary_item;

CREATE POLICY "Dictionary Items are viewable by everyone" ON dictionary_item
FOR SELECT TO public
USING (true);

CREATE POLICY "Admins can manage dictionary items" ON dictionary_item
FOR ALL TO authenticated
USING (is_admin());
