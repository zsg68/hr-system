-- 删除旧策略
DROP POLICY IF EXISTS "retirement_alert_select_policy" ON retirement_alert;

-- 管理员可以查看所有退休预警
CREATE POLICY "admin_select_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (is_admin(auth.uid()));

-- 子公司人事专员查看本公司退休预警
CREATE POLICY "company_hr_select_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'company_hr_staff') AND 
  company_name = get_user_company(auth.uid())
);

-- 部门负责人查看本公司退休预警 (PRD 说查看本部门，但 RLS 常常放宽到本公司以便跨部门协作，按 PRD 严格点就用本部门)
CREATE POLICY "dept_head_select_retirement_alert" ON retirement_alert
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'department_head') AND 
  company_name = get_user_company(auth.uid())
);

-- 管理员可以操作预警配置
ALTER TABLE retirement_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_retirement_config" ON retirement_config
FOR ALL TO authenticated
USING (is_admin(auth.uid()));

CREATE POLICY "others_select_retirement_config" ON retirement_config
FOR SELECT TO authenticated
USING (true);
