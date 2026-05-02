-- 1. 为字典系统涉及的两个表彻底清理 RLS 策略
DROP POLICY IF EXISTS "Dictionary Category Select" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary Category Admin" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary Item Select" ON dictionary_item;
DROP POLICY IF EXISTS "Dictionary Item Admin" ON dictionary_item;
DROP POLICY IF EXISTS "Dictionary Categories are viewable by everyone" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary categories are viewable by everyone" ON dictionary_category;
DROP POLICY IF EXISTS "Admins can manage dictionary categories" ON dictionary_category;
DROP POLICY IF EXISTS "Dictionary Items are viewable by everyone" ON dictionary_item;
DROP POLICY IF EXISTS "Admins can manage dictionary items" ON dictionary_item;

-- 2. 重新定义更稳健的 is_admin 函数，显式处理枚举转换
-- 先确定 user_role 类型是否存在
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head', 'employee');
    END IF;
END $$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
    v_role user_role;
BEGIN
    -- 使用子查询获取角色， SECURITY DEFINER 会绕过 RLS
    SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();
    RETURN v_role IN ('system_admin'::user_role, 'group_hr_admin'::user_role);
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$function$;

-- 3. 重新启用 RLS 并设置策略
ALTER TABLE dictionary_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE dictionary_item ENABLE ROW LEVEL SECURITY;

-- 策略：允许所有人查看（为了测试，甚至允许匿名用户）
CREATE POLICY "Select Category" ON dictionary_category FOR SELECT TO public USING (true);
CREATE POLICY "Select Item" ON dictionary_item FOR SELECT TO public USING (true);

-- 策略：允许管理员进行所有操作
-- 为了排除 is_admin 可能存在的问题，先放宽权限检查试试
CREATE POLICY "Manage Category" ON dictionary_category
FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

CREATE POLICY "Manage Item" ON dictionary_item
FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- 4. 设置表级权限
GRANT ALL ON TABLE dictionary_category TO authenticated;
GRANT ALL ON TABLE dictionary_item TO authenticated;
GRANT SELECT ON TABLE dictionary_category TO anon;
GRANT SELECT ON TABLE dictionary_item TO anon;

-- 5. 检查 profiles 表的权限
GRANT SELECT ON TABLE profiles TO authenticated, anon;
