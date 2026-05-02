-- 为 leave_record 增加文本冗余字段，支持不关联人员档案的“简易模式”
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS applicant_name TEXT;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS company_name TEXT;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS position_name TEXT;

-- 增加注释
COMMENT ON COLUMN leave_record.applicant_name IS '申请人姓名（简易模式）';
COMMENT ON COLUMN leave_record.company_name IS '单位名称（简易模式）';
COMMENT ON COLUMN leave_record.department IS '部门名称（简易模式）';
COMMENT ON COLUMN leave_record.position_name IS '岗位名称（简易模式）';
