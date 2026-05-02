-- Meeting Archive
DROP POLICY IF EXISTS "会议档案访问控制" ON meeting_archive;
CREATE POLICY "会议档案访问控制" ON meeting_archive
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), company_name, department));

-- Salary Payment
DROP POLICY IF EXISTS "薪酬发放记录访问控制" ON salary_payment;
CREATE POLICY "薪酬发放记录访问控制" ON salary_payment
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), org_unit, department));

-- Salary Budget
DROP POLICY IF EXISTS "薪酬预算访问控制" ON salary_budget;
CREATE POLICY "薪酬预算访问控制" ON salary_budget
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), org_unit, NULL));

-- Knowledge Base Document
DROP POLICY IF EXISTS "知识库文档访问控制" ON kb_document;
CREATE POLICY "知识库文档访问控制" ON kb_document
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), company_name, NULL));

-- Retirement Alert
DROP POLICY IF EXISTS "退休预警访问控制" ON retirement_alert;
CREATE POLICY "退休预警访问控制" ON retirement_alert
FOR ALL TO authenticated
USING (can_access_org_data(auth.uid(), company_name, department));
