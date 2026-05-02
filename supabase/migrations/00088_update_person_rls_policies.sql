-- Drop existing policies
DROP POLICY IF EXISTS "管理员可以查看所有人员" ON person;
DROP POLICY IF EXISTS "子公司人事专员查看本公司人员" ON person;
DROP POLICY IF EXISTS "部门负责人查看本公司人员" ON person;
DROP POLICY IF EXISTS "员工查看自己的信息" ON person;
DROP POLICY IF EXISTS "管理员可以插入人员" ON person;
DROP POLICY IF EXISTS "管理员可以更新人员" ON person;
DROP POLICY IF EXISTS "管理员可以删除人员" ON person;

-- Define new policies using the master can_access_person function
-- SELECT
CREATE POLICY "人员查询访问策略" ON person
FOR SELECT TO authenticated
USING (can_access_person(auth.uid(), company_name, department, id_card));

-- INSERT
CREATE POLICY "人员插入访问策略" ON person
FOR INSERT TO authenticated
WITH CHECK (
  is_admin(auth.uid()) OR 
  (has_role(auth.uid(), 'company_hr_staff') AND (company_name = get_user_company(auth.uid())))
);

-- UPDATE
CREATE POLICY "人员更新访问策略" ON person
FOR UPDATE TO authenticated
USING (can_access_person(auth.uid(), company_name, department, id_card))
WITH CHECK (
  is_admin(auth.uid()) OR 
  (has_role(auth.uid(), 'company_hr_staff') AND (company_name = get_user_company(auth.uid())))
);

-- DELETE
CREATE POLICY "人员删除访问策略" ON person
FOR DELETE TO authenticated
USING (is_admin(auth.uid()));
