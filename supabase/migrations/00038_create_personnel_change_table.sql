-- 创建人员变动表
CREATE TABLE IF NOT EXISTS personnel_change (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 变动类型：入职、离职、内部调动、晋升、降职、转正、试用期延长
  change_type TEXT NOT NULL CHECK (change_type IN ('入职', '离职', '内部调动', '晋升', '降职', '转正', '试用期延长', '借调', '返岗')),
  
  -- 人员信息
  person_id UUID REFERENCES person(id) ON DELETE CASCADE,
  person_name TEXT NOT NULL,
  id_card TEXT,
  
  -- 原部门/岗位信息
  from_company TEXT,
  from_department TEXT,
  from_position TEXT,
  from_level TEXT,
  
  -- 新部门/岗位信息
  to_company TEXT,
  to_department TEXT,
  to_position TEXT,
  to_level TEXT,
  
  -- 时间线
  application_date DATE,  -- 申请日期
  approval_date DATE,     -- 审批日期
  effective_date DATE NOT NULL,  -- 生效日期
  
  -- 审批状态：待审批、已批准、已驳回、已生效、已撤回
  approval_status TEXT NOT NULL DEFAULT '待审批' CHECK (approval_status IN ('待审批', '已批准', '已驳回', '已生效', '已撤回')),
  
  -- 审批人信息
  approver_id UUID REFERENCES profiles(id),
  approver_name TEXT,
  approval_comment TEXT,
  
  -- 变动原因
  change_reason TEXT,
  
  -- 备注
  remark TEXT,
  
  -- 附件（JSON 数组，存储文件 URL）
  attachments JSONB DEFAULT '[]'::jsonb,
  
  -- 创建人
  created_by UUID REFERENCES profiles(id),
  
  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_personnel_change_person_id ON personnel_change(person_id);
CREATE INDEX IF NOT EXISTS idx_personnel_change_type ON personnel_change(change_type);
CREATE INDEX IF NOT EXISTS idx_personnel_change_status ON personnel_change(approval_status);
CREATE INDEX IF NOT EXISTS idx_personnel_change_effective_date ON personnel_change(effective_date);
CREATE INDEX IF NOT EXISTS idx_personnel_change_company ON personnel_change(to_company);
CREATE INDEX IF NOT EXISTS idx_personnel_change_created_at ON personnel_change(created_at);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_personnel_change_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_personnel_change_updated_at
  BEFORE UPDATE ON personnel_change
  FOR EACH ROW
  EXECUTE FUNCTION update_personnel_change_updated_at();

-- RLS 策略
ALTER TABLE personnel_change ENABLE ROW LEVEL SECURITY;

-- 管理员可以查看所有变动记录
CREATE POLICY "管理员可以查看所有人员变动"
  ON personnel_change FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- 子公司人事专员只能查看本公司的变动记录
CREATE POLICY "子公司人事专员查看本公司人员变动"
  ON personnel_change FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'company_hr_staff') 
    AND to_company = get_user_company(auth.uid())
  );

-- 管理员可以插入变动记录
CREATE POLICY "管理员可以插入人员变动"
  ON personnel_change FOR INSERT
  TO authenticated
  WITH CHECK (
    is_admin(auth.uid()) 
    OR has_role(auth.uid(), 'company_hr_staff')
  );

-- 管理员可以更新变动记录
CREATE POLICY "管理员可以更新人员变动"
  ON personnel_change FOR UPDATE
  TO authenticated
  USING (
    is_admin(auth.uid()) 
    OR (
      has_role(auth.uid(), 'company_hr_staff') 
      AND to_company = get_user_company(auth.uid())
    )
  );

-- 管理员可以删除变动记录
CREATE POLICY "管理员可以删除人员变动"
  ON personnel_change FOR DELETE
  TO authenticated
  USING (is_admin(auth.uid()));

COMMENT ON TABLE personnel_change IS '人员变动记录表，用于追踪和管理组织内人员的各类变动情况';
COMMENT ON COLUMN personnel_change.change_type IS '变动类型：入职、离职、内部调动、晋升、降职、转正、试用期延长、借调、返岗';
COMMENT ON COLUMN personnel_change.approval_status IS '审批状态：待审批、已批准、已驳回、已生效、已撤回';
COMMENT ON COLUMN personnel_change.effective_date IS '变动生效日期，用于确定变动何时正式生效';