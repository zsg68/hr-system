-- 1. 临时将列改为 text
ALTER TABLE annual_assessment ALTER COLUMN assessment_result TYPE text;

-- 2. 删除并重新创建枚举类型
DROP TYPE assessment_result;
CREATE TYPE assessment_result AS ENUM ('优秀', '合格', '基本合格', '不合格', '不定等次');

-- 3. 数据迁移（由于列现在是 text，可以自由操作）
UPDATE annual_assessment SET assessment_result = '合格' WHERE assessment_result = '称职';
UPDATE annual_assessment SET assessment_result = '基本合格' WHERE assessment_result = '基本称职';
UPDATE annual_assessment SET assessment_result = '不合格' WHERE assessment_result = '不称职';

-- 4. 确保所有值都在新枚举范围内（如果还有非枚举值，改为'不定等次'）
UPDATE annual_assessment SET assessment_result = '不定等次' 
WHERE assessment_result NOT IN ('优秀', '合格', '基本合格', '不合格', '不定等次');

-- 5. 将列改回枚举类型
ALTER TABLE annual_assessment ALTER COLUMN assessment_result TYPE assessment_result USING assessment_result::assessment_result;
