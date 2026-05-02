-- 为 retirement_alert 添加 INSERT 和 DELETE 策略
-- 允许系统管理员、集团人事管理员、子公司人事专员进行操作，因为他们都可以触发扫描

CREATE POLICY "admin_insert_retirement_alert" ON retirement_alert
FOR INSERT TO authenticated
WITH CHECK (
  is_admin(auth.uid()) OR 
  has_role(auth.uid(), 'group_hr_admin') OR 
  has_role(auth.uid(), 'company_hr_staff')
);

CREATE POLICY "admin_delete_retirement_alert" ON retirement_alert
FOR DELETE TO authenticated
USING (
  is_admin(auth.uid()) OR 
  has_role(auth.uid(), 'group_hr_admin') OR 
  has_role(auth.uid(), 'company_hr_staff')
);

-- 同时也需要允许 UPDATE（虽然目前扫描是先删后增，但保留完整性）
CREATE POLICY "admin_update_retirement_alert" ON retirement_alert
FOR UPDATE TO authenticated
USING (
  is_admin(auth.uid()) OR 
  has_role(auth.uid(), 'group_hr_admin') OR 
  has_role(auth.uid(), 'company_hr_staff')
)
WITH CHECK (
  is_admin(auth.uid()) OR 
  has_role(auth.uid(), 'group_hr_admin') OR 
  has_role(auth.uid(), 'company_hr_staff')
);
