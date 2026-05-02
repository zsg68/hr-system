CREATE TABLE IF NOT EXISTS job_description (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  position_name TEXT NOT NULL UNIQUE,
  responsibilities TEXT,
  professional_requirements TEXT,
  experience_requirements TEXT,
  certificate_requirements TEXT,
  management_requirements TEXT,
  other_requirements TEXT,
  responsibility_scope TEXT,
  performance_standards TEXT,
  training_direction TEXT,
  promotion_direction TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE job_description ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow authenticated read" ON job_description FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated insert" ON job_description FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow authenticated update" ON job_description FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow authenticated delete" ON job_description FOR DELETE TO authenticated USING (true);

-- Insert sample data if empty
INSERT INTO job_description (position_name, responsibilities, professional_requirements, experience_requirements, certificate_requirements, management_requirements, responsibility_scope, training_direction, promotion_direction)
SELECT '人事行政经理', 
'1、建立并完善人力资源管理体系，设计人力资源管理模式(包含招聘、绩效培训、薪酬及员工发展等体系的全面建设)，制定和完善人力资源管理制度
2、制定岗位说明书，贯彻落实各岗位责任和工作标准，密切与营销、财务、行政等部门的工作联系，加强部门间的协调并配合工作
3、负责组织公司员工的招聘，录用，合同签订，建档，转正，辞退，离职，调动，考核等人事系列化基础管理工作
4、协调和指导本部门和各用人部门的人才招聘、员工培训、绩效考评、薪酬等工作的进行，确保企业人力资源的合理利用
5、根据企业实际情况进行人力资源整体分析和人才储备工作
6、组织制定公司人力资源发展的各种规划，并监督各项计划的实施
7、定期进行员工各项满意度的调查，做好员工关系管理
8、负责主持本部门的全面工作，组织并督促部门人员全面完成本部职责范围内各项工作任务
9、完成领导交办的临时性工作',
'人力资源管理、企业管理',
'三年以上',
'二级人力资源管理师证书',
'工作客观严谨，原则性强，具亲和力和战略眼光',
'1、与公司各部门、下属分公司之间保持工作联系和信息沟通
2、与人才网、人才市场、职介机构、猎头公司、劳动局、院校就业办、培训机构等保持有一定联系',
'人事总监',
'人事总监'
WHERE NOT EXISTS (SELECT 1 FROM job_description WHERE position_name = '人事行政经理');
