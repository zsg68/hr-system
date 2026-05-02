-- 修正薪酬预算表的 RLS 策略
DROP POLICY IF EXISTS "salary_budget_select_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_select_company" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_insert_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_insert_company" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_update_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_update_company" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_delete_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_delete_company" ON salary_budget;

-- 查询权限：管理员、集团 HR 看到所有；公司 HR、部门负责人看到本单位
CREATE POLICY "salary_budget_select_all" ON salary_budget
FOR SELECT TO authenticated
USING (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'));

CREATE POLICY "salary_budget_select_company" ON salary_budget
FOR SELECT TO authenticated
USING (auth.jwt() ->> 'role' IN ('company_hr_staff', 'department_head') AND org_unit = (auth.jwt() ->> 'company_name'));

-- 插入/更新/删除权限：管理员、集团 HR；公司 HR 仅限本单位；部门负责人无权修改
CREATE POLICY "salary_budget_modify_all" ON salary_budget
FOR ALL TO authenticated
USING (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'))
WITH CHECK (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'));

CREATE POLICY "salary_budget_modify_company" ON salary_budget
FOR ALL TO authenticated
USING (auth.jwt() ->> 'role' = 'company_hr_staff' AND org_unit = (auth.jwt() ->> 'company_name'))
WITH CHECK (auth.jwt() ->> 'role' = 'company_hr_staff' AND org_unit = (auth.jwt() ->> 'company_name'));


-- 修正薪酬发放记录表的 RLS 策略
DROP POLICY IF EXISTS "salary_payment_select_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_select_company" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_insert_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_insert_company" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_update_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_update_company" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_delete_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_delete_company" ON salary_payment;

-- 查询权限：管理员、集团 HR 看到所有；公司 HR、部门负责人看到本单位
CREATE POLICY "salary_payment_select_all" ON salary_payment
FOR SELECT TO authenticated
USING (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'));

CREATE POLICY "salary_payment_select_company" ON salary_payment
FOR SELECT TO authenticated
USING (auth.jwt() ->> 'role' IN ('company_hr_staff', 'department_head') AND org_unit = (auth.jwt() ->> 'company_name'));

-- 插入/更新/删除权限：管理员、集团 HR；公司 HR 仅限本单位
CREATE POLICY "salary_payment_modify_all" ON salary_payment
FOR ALL TO authenticated
USING (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'))
WITH CHECK (auth.jwt() ->> 'role' IN ('system_admin', 'group_hr_admin'));

CREATE POLICY "salary_payment_modify_company" ON salary_payment
FOR ALL TO authenticated
USING (auth.jwt() ->> 'role' = 'company_hr_staff' AND org_unit = (auth.jwt() ->> 'company_name'))
WITH CHECK (auth.jwt() ->> 'role' = 'company_hr_staff' AND org_unit = (auth.jwt() ->> 'company_name'));
