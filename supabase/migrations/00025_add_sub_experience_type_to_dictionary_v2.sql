-- 增加工作子经历类型字典
INSERT INTO dictionary_category (name, code, sort_order) VALUES
('工作子经历类型', 'sub_experience_type', 19);

-- sub_experience_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('sub_experience_type', '借调', '借调', 1),
('sub_experience_type', '挂职', '挂职', 2),
('sub_experience_type', '学习', '学习', 3);

-- 将相关列改为 TEXT
ALTER TABLE work_sub_experience ALTER COLUMN sub_type TYPE TEXT;
