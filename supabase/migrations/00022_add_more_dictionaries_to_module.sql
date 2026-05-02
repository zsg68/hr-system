-- 增加教育类型和学位字典
INSERT INTO dictionary_category (name, code, sort_order) VALUES
('教育类型', 'education_type', 8),
('学位', 'degree_type', 9);

-- education_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('education_type', '全日制', '全日制', 1),
('education_type', '在职', '在职', 2),
('education_type', '函授', '函授', 3),
('education_type', '党校', '党校', 4),
('education_type', '网络教育', '网络教育', 5),
('education_type', '自学考试', '自学考试', 6);

-- degree_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('degree_type', '博士', '博士', 1),
('degree_type', '硕士', '硕士', 2),
('degree_type', '学士', '学士', 3),
('degree_type', '无', '无', 4);

-- 将相关列改为 TEXT
ALTER TABLE education ALTER COLUMN education_type TYPE TEXT;
ALTER TABLE education ALTER COLUMN education_level TYPE TEXT;
ALTER TABLE education ALTER COLUMN degree TYPE TEXT;
