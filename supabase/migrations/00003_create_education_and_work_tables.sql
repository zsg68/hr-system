-- 教育类型枚举
CREATE TYPE education_type AS ENUM ('全日制', '在职', '函授', '党校', '网络教育', '自学考试');

-- 创建教育经历表
CREATE TABLE education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  education_type education_type NOT NULL,
  school text NOT NULL,
  major text NOT NULL,
  education_level education_level NOT NULL,
  degree degree_type,
  is_first_education boolean DEFAULT false,
  is_highest_education boolean DEFAULT false,
  start_date date NOT NULL,
  end_date date NOT NULL,
  certificate_number text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_education_person ON education(person_id);
CREATE INDEX idx_education_id_card ON education(id_card);

CREATE TRIGGER education_updated_at
  BEFORE UPDATE ON education
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- 创建工作经历表
CREATE TABLE work_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  start_date date NOT NULL,
  end_date date,
  company text NOT NULL,
  position text NOT NULL,
  description text,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_work_experience_person ON work_experience(person_id);
CREATE INDEX idx_work_experience_id_card ON work_experience(id_card);

CREATE TRIGGER work_experience_updated_at
  BEFORE UPDATE ON work_experience
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- 工作子经历类型枚举
CREATE TYPE sub_experience_type AS ENUM ('学习', '借调', '挂职');

-- 创建工作子经历表
CREATE TABLE work_sub_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_experience_id uuid NOT NULL REFERENCES work_experience(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  id_card text NOT NULL,
  
  start_date date NOT NULL,
  end_date date NOT NULL,
  content text NOT NULL,
  sub_type sub_experience_type NOT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_work_sub_experience_work ON work_sub_experience(work_experience_id);
CREATE INDEX idx_work_sub_experience_person ON work_sub_experience(person_id);

CREATE TRIGGER work_sub_experience_updated_at
  BEFORE UPDATE ON work_sub_experience
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- RLS策略（继承person表的权限逻辑）
ALTER TABLE education ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_sub_experience ENABLE ROW LEVEL SECURITY;

-- education表策略
CREATE POLICY "管理员可以查看所有教育经历" ON education
  FOR SELECT TO authenticated USING (
    is_admin(auth.uid()) OR
    EXISTS (SELECT 1 FROM person WHERE id = education.person_id AND (
      (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'department_head') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'employee') AND id_card = (SELECT username FROM profiles WHERE id = auth.uid()))
    ))
  );

CREATE POLICY "管理员可以操作教育经历" ON education
  FOR ALL TO authenticated USING (
    is_admin(auth.uid()) OR
    (has_role(auth.uid(), 'company_hr_staff') AND EXISTS (
      SELECT 1 FROM person WHERE id = education.person_id AND company_name = get_user_company(auth.uid())
    ))
  );

-- work_experience表策略
CREATE POLICY "管理员可以查看所有工作经历" ON work_experience
  FOR SELECT TO authenticated USING (
    is_admin(auth.uid()) OR
    EXISTS (SELECT 1 FROM person WHERE id = work_experience.person_id AND (
      (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'department_head') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'employee') AND id_card = (SELECT username FROM profiles WHERE id = auth.uid()))
    ))
  );

CREATE POLICY "管理员可以操作工作经历" ON work_experience
  FOR ALL TO authenticated USING (
    is_admin(auth.uid()) OR
    (has_role(auth.uid(), 'company_hr_staff') AND EXISTS (
      SELECT 1 FROM person WHERE id = work_experience.person_id AND company_name = get_user_company(auth.uid())
    ))
  );

-- work_sub_experience表策略
CREATE POLICY "管理员可以查看所有工作子经历" ON work_sub_experience
  FOR SELECT TO authenticated USING (
    is_admin(auth.uid()) OR
    EXISTS (SELECT 1 FROM person WHERE id = work_sub_experience.person_id AND (
      (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'department_head') AND company_name = get_user_company(auth.uid())) OR
      (has_role(auth.uid(), 'employee') AND id_card = (SELECT username FROM profiles WHERE id = auth.uid()))
    ))
  );

CREATE POLICY "管理员可以操作工作子经历" ON work_sub_experience
  FOR ALL TO authenticated USING (
    is_admin(auth.uid()) OR
    (has_role(auth.uid(), 'company_hr_staff') AND EXISTS (
      SELECT 1 FROM person WHERE id = work_sub_experience.person_id AND company_name = get_user_company(auth.uid())
    ))
  );