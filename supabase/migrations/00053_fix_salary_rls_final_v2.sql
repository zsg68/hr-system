-- 彻底重置薪酬管理相关的 RLS 策略，不依赖辅助函数，直接查询 profiles 表
DROP POLICY IF EXISTS "salary_budget_select_admin" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_select_limited" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_modify_admin" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_modify_company" ON salary_budget;

DROP POLICY IF EXISTS "salary_payment_select_admin" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_select_limited" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_modify_admin" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_modify_company" ON salary_payment;

-- 薪酬预算表 (salary_budget)
-- 查询权限
CREATE POLICY "salary_budget_select" ON salary_budget
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role IN ('company_hr_staff', 'department_head') AND org_unit = company_name)
        )
    )
);

-- 插入权限
CREATE POLICY "salary_budget_insert" ON salary_budget
FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);

-- 更新权限
CREATE POLICY "salary_budget_update" ON salary_budget
FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);

-- 删除权限
CREATE POLICY "salary_budget_delete" ON salary_budget
FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);


-- 薪酬发放记录表 (salary_payment)
-- 查询权限
CREATE POLICY "salary_payment_select" ON salary_payment
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role IN ('company_hr_staff', 'department_head') AND org_unit = company_name)
        )
    )
);

-- 插入权限
CREATE POLICY "salary_payment_insert" ON salary_payment
FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);

-- 更新权限
CREATE POLICY "salary_payment_update" ON salary_payment
FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);

-- 删除权限
CREATE POLICY "salary_payment_delete" ON salary_payment
FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND (
            role IN ('system_admin', 'group_hr_admin')
            OR (role = 'company_hr_staff' AND org_unit = company_name)
        )
    )
);
