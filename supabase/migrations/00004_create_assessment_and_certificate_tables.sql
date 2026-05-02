-- 考核结果枚举
CREATE TYPE assessment_result AS ENUM ('优秀', '称职', '基本称职', '不称职');

-- 创建年度考核表
CREATE TABLE annual_assessment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  assessment_year int NOT NULL,
  assessment_result assessment_result NOT NULL,
  assessment_score numeric(5,2),
  department text NOT NULL,
  position text NOT NULL,
  assessor text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_annual_assessment_person ON annual_assessment(person_id);
CREATE TRIGGER annual_assessment_updated_at BEFORE UPDATE ON annual_assessment FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 职称级别枚举
CREATE TYPE title_level AS ENUM ('高级', '中级', '初级');

-- 创建职称证书表
CREATE TABLE professional_title (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  title_level title_level NOT NULL,
  title_name text NOT NULL,
  major text NOT NULL,
  obtain_date date NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_professional_title_person ON professional_title(person_id);
CREATE TRIGGER professional_title_updated_at BEFORE UPDATE ON professional_title FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 创建注册/执业资格表
CREATE TABLE registration_qualification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  certificate_name text NOT NULL,
  major text NOT NULL,
  obtain_date date NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_registration_qualification_person ON registration_qualification(person_id);
CREATE TRIGGER registration_qualification_updated_at BEFORE UPDATE ON registration_qualification FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 创建职业资格表
CREATE TABLE vocational_qualification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  certificate_name text NOT NULL,
  obtain_date date NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_vocational_qualification_person ON vocational_qualification(person_id);
CREATE TRIGGER vocational_qualification_updated_at BEFORE UPDATE ON vocational_qualification FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 创建出国证件表
CREATE TABLE passport (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  document_name text NOT NULL,
  document_number text NOT NULL,
  valid_from date NOT NULL,
  valid_to date NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_passport_person ON passport(person_id);
CREATE TRIGGER passport_updated_at BEFORE UPDATE ON passport FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 奖惩类型枚举
CREATE TYPE reward_punishment_type AS ENUM ('奖励', '处分');

-- 创建奖惩情况表
CREATE TABLE reward_punishment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  rp_date date NOT NULL,
  rp_item text NOT NULL,
  rp_type reward_punishment_type NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reward_punishment_person ON reward_punishment(person_id);
CREATE TRIGGER reward_punishment_updated_at BEFORE UPDATE ON reward_punishment FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 为所有表添加RLS策略（继承person表的权限逻辑）
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY['annual_assessment', 'professional_title', 'registration_qualification', 'vocational_qualification', 'passport', 'reward_punishment'])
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