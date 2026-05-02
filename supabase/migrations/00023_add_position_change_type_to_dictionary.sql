-- 增加岗位变动类型字典
INSERT INTO dictionary_category (name, code, sort_order) VALUES
('岗位变动类型', 'change_type', 10);

-- change_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('change_type', '晋升', '晋升', 1),
('change_type', '平调', '平调', 2),
('change_type', '降职', '降职', 3),
('change_type', '轮岗', '轮岗', 4);

-- 将相关列改为 TEXT
ALTER TABLE position_change ALTER COLUMN change_type TYPE TEXT;
