-- 修改 annual_assessment 表结构
ALTER TABLE annual_assessment 
DROP COLUMN IF EXISTS assessment_score,
DROP COLUMN IF EXISTS department,
DROP COLUMN IF EXISTS position,
DROP COLUMN IF EXISTS assessor;

-- 修改 assessment_year 类型为 text 以支持 "xxxx" 格式，并增加备注字段
-- 注意：如果原本有数据，直接修改类型可能会有问题，但在这里通常是清空或转换。
-- 为了安全，我们先删除再添加，或者修改。
ALTER TABLE annual_assessment ALTER COLUMN assessment_year TYPE text USING TO_CHAR(assessment_year, 'YYYY');
ALTER TABLE annual_assessment ADD COLUMN IF NOT EXISTS remarks text;
