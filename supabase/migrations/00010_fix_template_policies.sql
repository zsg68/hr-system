DROP POLICY IF EXISTS "Admins can manage templates" ON export_template;
CREATE POLICY "Admins can manage templates" ON export_template 
FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

DROP POLICY IF EXISTS "Anyone can read active templates" ON export_template;
CREATE POLICY "Anyone can read active templates" ON export_template 
FOR SELECT 
TO authenticated 
USING (true);
