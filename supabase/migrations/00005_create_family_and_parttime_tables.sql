-- 创建家庭成员及社会关系表
CREATE TABLE family_member (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  relationship text NOT NULL,
  member_name text NOT NULL,
  member_id_card text,
  birth_date date,
  political_status political_status,
  work_or_study_unit text,
  position text,
  mobile_phone text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_family_member_person ON family_member(person_id);
CREATE TRIGGER family_member_updated_at BEFORE UPDATE ON family_member FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 单位类型枚举
CREATE TYPE unit_type AS ENUM ('事业单位', '国企', '社会组织');

-- 创建兼职情况表
CREATE TABLE parttime (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  current_company_position text NOT NULL,
  parttime_company text NOT NULL,
  unit_type unit_type NOT NULL,
  parttime_position text NOT NULL,
  parttime_date date NOT NULL,
  parttime_term int,
  is_approved boolean DEFAULT false,
  approval_department text,
  remuneration_info text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_parttime_person ON parttime(person_id);
CREATE TRIGGER parttime_updated_at BEFORE UPDATE ON parttime FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 合同状态枚举
CREATE TYPE contract_status AS ENUM ('生效中', '已到期', '已终止');

-- 创建合同信息表
CREATE TABLE contract (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  contract_type text NOT NULL,
  contract_number text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  contract_period int NOT NULL,
  contract_company text NOT NULL,
  probation_months int,
  contract_status contract_status NOT NULL DEFAULT '生效中',
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contract_person ON contract(person_id);
CREATE TRIGGER contract_updated_at BEFORE UPDATE ON contract FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 岗位变动类型枚举
CREATE TYPE position_change_type AS ENUM ('晋升', '平调', '降职', '轮岗');

-- 创建岗位变动表
CREATE TABLE position_change (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  change_type position_change_type NOT NULL,
  from_department text NOT NULL,
  from_position text NOT NULL,
  to_department text NOT NULL,
  to_position text NOT NULL,
  change_date date NOT NULL,
  change_reason text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_position_change_person ON position_change(person_id);
CREATE TRIGGER position_change_updated_at BEFORE UPDATE ON position_change FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 为所有表添加RLS策略
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY['family_member', 'parttime', 'contract', 'position_change'])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    
    EXECUTE format('CREATE POLICY "管理员可以查看所有%I" ON %I FOR SELECT TO authenticated USING (
      is_admin(auth.uid()) OR
      EXISTS (SELECT 1 FROM person WHERE id = %I.person_id AND (
        (has_role(auth.uid(), ''company_hr_staff'') AND company_name = get_user_company(auth.uid())) OR
        (has_role(auth.uid(), ''department_head'') AND company_name = get_user_company(auth.uid())) OR
        (has_role(auth.uid(), ''employee'') AND id_card = (SELECT username FROM profiles WHERE id = auth.uid()))
      ))
    )', tbl, tbl, tbl);
    
    EXECUTE format('CREATE POLICY "管理员可以操作%I" ON %I FOR ALL TO authenticated USING (
      is_admin(auth.uid()) OR
      (has_role(auth.uid(), ''company_hr_staff'') AND EXISTS (
        SELECT 1 FROM person WHERE id = %I.person_id AND company_name = get_user_company(auth.uid())
      ))
    )', tbl, tbl, tbl);
  END LOOP;
END $$;