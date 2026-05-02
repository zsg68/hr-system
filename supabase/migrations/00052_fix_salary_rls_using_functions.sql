-- 重新配置薪酬预算表的 RLS 策略，使用已定义的系统函数
DROP POLICY IF EXISTS "salary_budget_select_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_select_company" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_modify_all" ON salary_budget;
DROP POLICY IF EXISTS "salary_budget_modify_company" ON salary_budget;

-- 查询权限：管理员和集团 HR 看到所有；子公司 HR 和部门负责人看到本公司
CREATE POLICY "salary_budget_select_admin" ON salary_budget
FOR SELECT TO authenticated
USING (is_admin(auth.uid()));

CREATE POLICY "salary_budget_select_limited" ON salary_budget
FOR SELECT TO authenticated
USING (
  (has_role(auth.uid(), 'company_hr_staff') OR has_role(auth.uid(), 'department_head'))
  AND org_unit = get_user_company(auth.uid())
);

-- 修改权限：管理员和集团 HR；子公司 HR 仅限本公司
CREATE POLICY "salary_budget_modify_admin" ON salary_budget
FOR ALL TO authenticated
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "salary_budget_modify_company" ON salary_budget
FOR ALL TO authenticated
USING (has_role(auth.uid(), 'company_hr_staff') AND org_unit = get_user_company(auth.uid()))
WITH CHECK (has_role(auth.uid(), 'company_hr_staff') AND org_unit = get_user_company(auth.uid()));


-- 重新配置薪酬发放记录表的 RLS 策略
DROP POLICY IF EXISTS "salary_payment_select_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_select_company" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_modify_all" ON salary_payment;
DROP POLICY IF EXISTS "salary_payment_modify_company" ON salary_payment;

-- 查询权限：管理员和集团 HR 看到所有；子公司 HR 和部门负责人看到本公司
CREATE POLICY "salary_payment_select_admin" ON salary_payment
FOR SELECT TO authenticated
USING (is_admin(auth.uid()));

CREATE POLICY "salary_payment_select_limited" ON salary_payment
FOR SELECT TO authenticated
USING (
  (has_role(auth.uid(), 'company_hr_staff') OR has_role(auth.uid(), 'department_head'))
  AND org_unit = get_user_company(auth.uid())
);

-- 修改权限：管理员和集团 HR；子公司 HR 仅限本公司
CREATE POLICY "salary_payment_modify_admin" ON salary_payment
FOR ALL TO authenticated
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "salary_payment_modify_company" ON salary_payment
FOR ALL TO authenticated
USING (has_role(auth.uid(), 'company_hr_staff') AND org_unit = get_user_company(auth.uid()))
WITH CHECK (has_role(auth.uid(), 'company_hr_staff') AND org_unit = get_user_company(auth.uid()));
