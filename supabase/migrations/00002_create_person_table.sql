-- 创建身份编制枚举
CREATE TYPE identity_type AS ENUM ('原A类', '原B类', '合同制', '市场化', '劳务派遣', '项目用工');

-- 创建职级枚举
CREATE TYPE job_level AS ENUM ('L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', '副股');

-- 创建政治面貌枚举
CREATE TYPE political_status AS ENUM ('中共党员', '共青团员', '民主党派', '群众');

-- 创建人员状态枚举
CREATE TYPE person_status AS ENUM ('在职', '离职', '退休', '借调');

-- 创建学历枚举
CREATE TYPE education_level AS ENUM ('博士', '硕士', '本科', '大专', '中专', '高中', '初中');

-- 创建学位枚举
CREATE TYPE degree_type AS ENUM ('博士', '硕士', '学士', '无');

-- 创建人员主表
CREATE TABLE person (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 基本信息
  name text NOT NULL,
  id_card text UNIQUE NOT NULL CHECK (length(id_card) = 18),
  gender text NOT NULL CHECK (gender IN ('男', '女')),
  ethnicity text NOT NULL,
  native_place text NOT NULL,
  birth_date date NOT NULL,
  
  -- 工作信息
  identity_type identity_type NOT NULL,
  department text NOT NULL,
  current_position text NOT NULL,
  current_level job_level NOT NULL,
  current_position_date date NOT NULL,
  same_level_date date NOT NULL,
  work_start_date date NOT NULL,
  group_join_date date NOT NULL,
  
  -- 政治面貌
  political_status political_status NOT NULL,
  party_join_date date,
  party_member_date date,
  
  -- 地址信息
  household_address text NOT NULL,
  residence_address text NOT NULL,
  
  -- 教育信息
  full_time_education education_level NOT NULL,
  full_time_degree degree_type,
  full_time_school_major text NOT NULL,
  part_time_education education_level,
  part_time_degree degree_type,
  part_time_school_major text,
  
  -- 联系信息
  salary_bank_card text NOT NULL,
  vehicle_plate text,
  person_status person_status NOT NULL DEFAULT '在职',
  email text,
  mobile_phone text NOT NULL,
  short_number text,
  emergency_contact text NOT NULL,
  emergency_phone text NOT NULL,
  
  -- 所属单位
  company_name text NOT NULL,
  
  -- 元数据
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 创建索引
CREATE INDEX idx_person_id_card ON person(id_card);
CREATE INDEX idx_person_name ON person(name);
CREATE INDEX idx_person_company ON person(company_name);
CREATE INDEX idx_person_status ON person(person_status);
CREATE INDEX idx_person_mobile ON person(mobile_phone);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER person_updated_at
  BEFORE UPDATE ON person
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- RLS策略
ALTER TABLE person ENABLE ROW LEVEL SECURITY;

-- 管理员可以查看所有人员
CREATE POLICY "管理员可以查看所有人员" ON person
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- 子公司人事专员只能查看本公司人员
CREATE POLICY "子公司人事专员查看本公司人员" ON person
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'company_hr_staff') 
    AND company_name = get_user_company(auth.uid())
  );

-- 部门负责人可以查看本部门人员（暂时简化为查看本公司）
CREATE POLICY "部门负责人查看本公司人员" ON person
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'department_head') 
    AND company_name = get_user_company(auth.uid())
  );

-- 员工可以查看自己的信息（通过身份证关联）
CREATE POLICY "员工查看自己的信息" ON person
  FOR SELECT TO authenticated 
  USING (
    has_role(auth.uid(), 'employee') 
    AND id_card = (SELECT username FROM profiles WHERE id = auth.uid())
  );

-- 管理员可以插入人员
CREATE POLICY "管理员可以插入人员" ON person
  FOR INSERT TO authenticated 
  WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'company_hr_staff'));

-- 管理员可以更新人员
CREATE POLICY "管理员可以更新人员" ON person
  FOR UPDATE TO authenticated 
  USING (is_admin(auth.uid()) OR (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid())));

-- 管理员可以删除人员
CREATE POLICY "管理员可以删除人员" ON person
  FOR DELETE TO authenticated 
  USING (is_admin(auth.uid()));