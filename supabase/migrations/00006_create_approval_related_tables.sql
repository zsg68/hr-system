-- 创建入职备案表
CREATE TABLE entry_record (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  recruitment_reason text NOT NULL,
  department_opinion text,
  hr_department_opinion text,
  remarks text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_entry_record_person ON entry_record(person_id);
CREATE TRIGGER entry_record_updated_at BEFORE UPDATE ON entry_record FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 离职类型枚举
CREATE TYPE dimission_type AS ENUM ('辞职', '辞退', '合同终止');

-- 创建离职审批表
CREATE TABLE dimission_record (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  dimission_date date NOT NULL,
  work_months int NOT NULL,
  dimission_type dimission_type NOT NULL,
  dimission_reason text NOT NULL,
  approval_opinions jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_dimission_record_person ON dimission_record(person_id);
CREATE TRIGGER dimission_record_updated_at BEFORE UPDATE ON dimission_record FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 创建借调审批表
CREATE TABLE secondment_record (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  from_company text NOT NULL,
  to_company text NOT NULL,
  secondment_reason text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  approval_opinions jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_secondment_record_person ON secondment_record(person_id);
CREATE TRIGGER secondment_record_updated_at BEFORE UPDATE ON secondment_record FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 创建薪酬调整表
CREATE TABLE salary_adjust (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  adjust_reason text NOT NULL,
  effective_date date NOT NULL,
  approval_opinions jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_salary_adjust_person ON salary_adjust(person_id);
CREATE TRIGGER salary_adjust_updated_at BEFORE UPDATE ON salary_adjust FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 评定等级枚举
CREATE TYPE evaluation_grade AS ENUM ('不合格', '合格', '良好', '优秀');

-- 综合评价结果枚举
CREATE TYPE evaluation_result AS ENUM ('按期转正', '不合格退回', '延长试用期');

-- 创建试用期综合评价表
CREATE TABLE probation_evaluation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  probation_start_date date NOT NULL,
  probation_end_date date NOT NULL,
  former_company_position text,
  current_position text NOT NULL,
  
  work_attitude_score numeric(5,2) NOT NULL CHECK (work_attitude_score <= 16),
  professional_skill_score numeric(5,2) NOT NULL CHECK (professional_skill_score <= 16),
  management_ability_score numeric(5,2) NOT NULL CHECK (management_ability_score <= 18),
  work_result_score numeric(5,2) NOT NULL CHECK (work_result_score <= 50),
  total_score numeric(5,2) GENERATED ALWAYS AS (work_attitude_score + professional_skill_score + management_ability_score + work_result_score) STORED,
  
  evaluation_grade evaluation_grade NOT NULL,
  evaluation_result evaluation_result NOT NULL,
  approval_opinions jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_probation_evaluation_person ON probation_evaluation(person_id);
CREATE TRIGGER probation_evaluation_updated_at BEFORE UPDATE ON probation_evaluation FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 岗位类别枚举
CREATE TYPE position_category AS ENUM ('管理', '专业技术', '工人');

-- 创建女职工退休年龄确认表
CREATE TABLE retirement_confirm (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  id_card_birth_date date NOT NULL,
  archive_birth_date date NOT NULL,
  work_start_date date NOT NULL,
  current_company text NOT NULL,
  continuous_work_months int NOT NULL,
  position_category position_category NOT NULL,
  work_history text,
  apply_retirement_age int NOT NULL,
  approval_opinions jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_retirement_confirm_person ON retirement_confirm(person_id);
CREATE TRIGGER retirement_confirm_updated_at BEFORE UPDATE ON retirement_confirm FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 为所有表添加RLS策略
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY['entry_record', 'dimission_record', 'secondment_record', 'salary_adjust', 'probation_evaluation', 'retirement_confirm'])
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