-- 创建更健壮的权限检查函数 (SECURITY DEFINER 以绕过 RLS 限制)
CREATE OR REPLACE FUNCTION public.check_salary_access(target_org_unit text, action_type text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_user_id uuid := auth.uid();
    v_role user_role;
    v_company text;
BEGIN
    -- 如果未登录，拒绝访问
    IF v_user_id IS NULL THEN
        RETURN FALSE;
    END IF;

    -- 获取用户信息
    SELECT role, company_name INTO v_role, v_company
    FROM profiles
    WHERE id = v_user_id;

    -- 如果用户信息不存在，拒绝访问
    IF v_role IS NULL THEN
        RETURN FALSE;
    END IF;

    -- 逻辑判断
    -- 管理员和集团 HR 拥有完全访问权限
    IF v_role IN ('system_admin', 'group_hr_admin') THEN
        RETURN TRUE;
    END IF;

    -- 子公司 HR 角色
    IF v_role = 'company_hr_staff' THEN
        RETURN target_org_unit = v_company;
    END IF;

    -- 部门负责人角色（仅限查询）
    IF v_role = 'department_head' THEN
        IF action_type = 'SELECT' THEN
            RETURN target_org_unit = v_company;
        ELSE
            RETURN FALSE;
        END IF;
    END IF;

    RETURN FALSE;
END;
$function$;

-- 重置薪酬管理相关的 RLS 策略
DROP POLICY IF EXISTS "salary_budget_select" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_insert" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_update" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_delete" ON salary_budget;

DROP POLICY IF EXISTS "salary_payment_select" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_insert" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_update" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_delete" ON salary_payment;

-- 薪酬预算表 (salary_budget)
CREATE POLICY "salary_budget_select_policy" ON salary_budget
FOR SELECT TO authenticated
USING (check_salary_access(org_unit, 'SELECT'));

CREATE POLICY "salary_budget_insert_policy" ON salary_budget
FOR INSERT TO authenticated
WITH CHECK (check_salary_access(org_unit, 'INSERT'));

CREATE POLICY "salary_budget_update_policy" ON salary_budget
FOR UPDATE TO authenticated
USING (check_salary_access(org_unit, 'UPDATE'))
WITH CHECK (check_salary_access(org_unit, 'UPDATE'));

CREATE POLICY "salary_budget_delete_policy" ON salary_budget
FOR DELETE TO authenticated
USING (check_salary_access(org_unit, 'DELETE'));

-- 薪酬发放记录表 (salary_payment)
CREATE POLICY "salary_payment_select_policy" ON salary_payment
FOR SELECT TO authenticated
USING (check_salary_access(org_unit, 'SELECT'));

CREATE POLICY "salary_payment_insert_policy" ON salary_payment
FOR INSERT TO authenticated
WITH CHECK (check_salary_access(org_unit, 'INSERT'));

CREATE POLICY "salary_payment_update_policy" ON salary_payment
FOR UPDATE TO authenticated
USING (check_salary_access(org_unit, 'UPDATE'))
WITH CHECK (check_salary_access(org_unit, 'UPDATE'));

CREATE POLICY "salary_payment_delete_policy" ON salary_payment
FOR DELETE TO authenticated
USING (check_salary_access(org_unit, 'DELETE'));
