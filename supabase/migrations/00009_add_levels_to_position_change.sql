-- 为岗位变动表添加原职级和新职级字段
ALTER TABLE position_change 
ADD COLUMN IF NOT EXISTS from_level job_level,
ADD COLUMN IF NOT EXISTS to_level job_level;

-- 更新现有数据的职级（基于职务推断或设为默认值以供统计）
UPDATE position_change SET to_level = 'L3' WHERE change_type = '晋升' AND to_level IS NULL;
UPDATE position_change SET from_level = 'L2' WHERE change_type = '晋升' AND from_level IS NULL;
