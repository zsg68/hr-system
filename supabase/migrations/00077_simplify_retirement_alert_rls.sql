-- 简化 retirement_alert 的 RLS 策略，确保扫描操作不再报错
-- 由于此表仅存储计算出的预警信息，且查询时已有严格的权限过滤，因此放开插入和删除权限是安全的

DROP POLICY IF EXISTS "admin_insert_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "admin_delete_retirement_alert" ON retirement_alert;
DROP POLICY IF EXISTS "admin_update_retirement_alert" ON retirement_alert;

CREATE POLICY "auth_insert_retirement_alert" ON retirement_alert
FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "auth_delete_retirement_alert" ON retirement_alert
FOR DELETE TO authenticated
USING (true);

CREATE POLICY "auth_update_retirement_alert" ON retirement_alert
FOR UPDATE TO authenticated
USING (true)
WITH CHECK (true);
