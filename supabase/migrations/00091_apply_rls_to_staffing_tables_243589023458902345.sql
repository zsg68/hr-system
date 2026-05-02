-- Staffing Quota
DROP POLICY IF EXISTS "编制管理访问控制" ON staffing_quota;
CREATE POLICY "编制管理访问控制" ON staffing_quota
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), company_name, department));

-- Org Dept Position
DROP POLICY IF EXISTS "组织岗位管理访问控制" ON org_dept_position;
CREATE POLICY "组织岗位管理访问控制" ON org_dept_position
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), org_name, dept_name));
