-- 更改操作日志表策略，允许有权限查看对应人员的用户查看日志
DROP POLICY IF EXISTS "管理员可以查看所有日志" ON operation_log;

CREATE POLICY "根据人员访问权限查看日志" ON operation_log
FOR SELECT TO authenticated
USING (
  (person_id IS NULL AND (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role::text IN ('system_admin', 'group_hr_admin')
    )
  ))
  OR 
  (person_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM person p 
    WHERE p.id = person_id 
    AND can_access_person(auth.uid(), p.company_name, p.department, p.id_card)
  ))
);
