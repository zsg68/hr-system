-- 创建组织架构与岗位编制管理表
CREATE TABLE IF NOT EXISTS org_dept_position (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_name TEXT NOT NULL,
  dept_name TEXT NOT NULL,
  position_name TEXT NOT NULL,
  planned_count INTEGER NOT NULL DEFAULT 0 CHECK (planned_count >= 0),
  actual_count INTEGER NOT NULL DEFAULT 0 CHECK (actual_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (org_name, dept_name, position_name)
);

-- 创建索引加速查询
CREATE INDEX IF NOT EXISTS idx_org_dept_position_org ON org_dept_position(org_name);
CREATE INDEX IF NOT EXISTS idx_org_dept_position_org_dept ON org_dept_position(org_name, dept_name);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_org_dept_position_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_org_dept_position_updated_at
BEFORE UPDATE ON org_dept_position
FOR EACH ROW
EXECUTE FUNCTION update_org_dept_position_updated_at();

-- 启用 RLS
ALTER TABLE org_dept_position ENABLE ROW LEVEL SECURITY;

-- 创建 RLS 策略辅助函数
CREATE OR REPLACE FUNCTION can_manage_staffing()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role IN ('system_admin', 'group_hr_admin')
  );
$$;

CREATE OR REPLACE FUNCTION can_view_staffing_org(org_name_param TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND (
      role IN ('system_admin', 'group_hr_admin')
      OR (role = 'company_hr_staff' AND company_name = org_name_param)
    )
  );
$$;

-- RLS 策略：系统管理员和集团人事管理员可查看所有数据
CREATE POLICY "policy_select_org_dept_position_admin" ON org_dept_position
FOR SELECT TO authenticated
USING (can_manage_staffing());

-- RLS 策略：子公司人事专员只能查看本公司数据
CREATE POLICY "policy_select_org_dept_position_company" ON org_dept_position
FOR SELECT TO authenticated
USING (can_view_staffing_org(org_name));

-- RLS 策略：系统管理员和集团人事管理员可插入数据
CREATE POLICY "policy_insert_org_dept_position" ON org_dept_position
FOR INSERT TO authenticated
WITH CHECK (can_manage_staffing());

-- RLS 策略：系统管理员和集团人事管理员可更新数据
CREATE POLICY "policy_update_org_dept_position" ON org_dept_position
FOR UPDATE TO authenticated
USING (can_manage_staffing())
WITH CHECK (can_manage_staffing());

-- RLS 策略：系统管理员和集团人事管理员可删除数据
CREATE POLICY "policy_delete_org_dept_position" ON org_dept_position
FOR DELETE TO authenticated
USING (can_manage_staffing());