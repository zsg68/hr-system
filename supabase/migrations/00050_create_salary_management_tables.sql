-- 创建薪酬预算管理表
CREATE TABLE IF NOT EXISTS salary_budget (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_year INTEGER NOT NULL,
  org_unit TEXT NOT NULL,
  last_year_actual NUMERIC(12, 2),
  adjustment_ratio NUMERIC(5, 2),
  current_year_budget NUMERIC(12, 2) NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(budget_year, org_unit)
);

-- 创建薪酬发放记录表
CREATE TABLE IF NOT EXISTS salary_payment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_year INTEGER NOT NULL,
  payment_month INTEGER,
  person_id UUID REFERENCES person(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  id_card TEXT NOT NULL,
  org_unit TEXT NOT NULL,
  department TEXT NOT NULL,
  position TEXT NOT NULL,
  actual_amount NUMERIC(12, 2) NOT NULL CHECK (actual_amount >= 0),
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引以提升查询性能
CREATE INDEX IF NOT EXISTS idx_salary_budget_year_org ON salary_budget(budget_year, org_unit);
CREATE INDEX IF NOT EXISTS idx_salary_payment_year_month ON salary_payment(payment_year, payment_month);
CREATE INDEX IF NOT EXISTS idx_salary_payment_person ON salary_payment(person_id);
CREATE INDEX IF NOT EXISTS idx_salary_payment_org ON salary_payment(org_unit);

-- 创建 updated_at 触发器
CREATE OR REPLACE FUNCTION update_salary_budget_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_salary_budget_updated_at
BEFORE UPDATE ON salary_budget
FOR EACH ROW
EXECUTE FUNCTION update_salary_budget_updated_at();

CREATE OR REPLACE FUNCTION update_salary_payment_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_salary_payment_updated_at
BEFORE UPDATE ON salary_payment
FOR EACH ROW
EXECUTE FUNCTION update_salary_payment_updated_at();

-- 启用 RLS
ALTER TABLE salary_budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE salary_payment ENABLE ROW LEVEL SECURITY;

-- 薪酬预算表 RLS 策略
-- 管理员和集团人事管理员可查看所有数据
CREATE POLICY "salary_budget_select_all" ON salary_budget
FOR SELECT TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可查看本公司数据
CREATE POLICY "salary_budget_select_company" ON salary_budget
FOR SELECT TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可插入所有数据
CREATE POLICY "salary_budget_insert_all" ON salary_budget
FOR INSERT TO authenticated
WITH CHECK (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可插入本公司数据
CREATE POLICY "salary_budget_insert_company" ON salary_budget
FOR INSERT TO authenticated
WITH CHECK (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可更新所有数据
CREATE POLICY "salary_budget_update_all" ON salary_budget
FOR UPDATE TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可更新本公司数据
CREATE POLICY "salary_budget_update_company" ON salary_budget
FOR UPDATE TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可删除所有数据
CREATE POLICY "salary_budget_delete_all" ON salary_budget
FOR DELETE TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可删除本公司数据
CREATE POLICY "salary_budget_delete_company" ON salary_budget
FOR DELETE TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 薪酬发放记录表 RLS 策略
-- 管理员和集团人事管理员可查看所有数据
CREATE POLICY "salary_payment_select_all" ON salary_payment
FOR SELECT TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可查看本公司数据
CREATE POLICY "salary_payment_select_company" ON salary_payment
FOR SELECT TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可插入所有数据
CREATE POLICY "salary_payment_insert_all" ON salary_payment
FOR INSERT TO authenticated
WITH CHECK (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可插入本公司数据
CREATE POLICY "salary_payment_insert_company" ON salary_payment
FOR INSERT TO authenticated
WITH CHECK (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可更新所有数据
CREATE POLICY "salary_payment_update_all" ON salary_payment
FOR UPDATE TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可更新本公司数据
CREATE POLICY "salary_payment_update_company" ON salary_payment
FOR UPDATE TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);

-- 管理员和集团人事管理员可删除所有数据
CREATE POLICY "salary_payment_delete_all" ON salary_payment
FOR DELETE TO authenticated
USING (
  auth.jwt() ->> 'role' IN ('admin', 'group_hr')
);

-- 子公司人事专员仅可删除本公司数据
CREATE POLICY "salary_payment_delete_company" ON salary_payment
FOR DELETE TO authenticated
USING (
  auth.jwt() ->> 'role' = 'company_hr' AND
  org_unit = (auth.jwt() ->> 'company_name')
);