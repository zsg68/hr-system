-- 增加剩余的所有字典
INSERT INTO dictionary_category (name, code, sort_order) VALUES
('职称级别', 'title_level', 11),
('奖惩类型', 'rp_type', 12),
('单位类型', 'unit_type', 13),
('合同状态', 'contract_status', 14),
('离职类型', 'dimission_type', 15),
('评定等级', 'evaluation_grade', 16),
('综合评价结果', 'evaluation_result', 17),
('岗位类别', 'position_category', 18);

-- title_level
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('title_level', '高级', '高级', 1),
('title_level', '中级', '中级', 2),
('title_level', '初级', '初级', 3);

-- rp_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('rp_type', '奖励', '奖励', 1),
('rp_type', '处分', '处分', 2);

-- unit_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('unit_type', '事业单位', '事业单位', 1),
('unit_type', '国企', '国企', 2),
('unit_type', '社会组织', '社会组织', 3);

-- contract_status
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('contract_status', '生效中', '生效中', 1),
('contract_status', '已到期', '已到期', 2),
('contract_status', '已终止', '已终止', 3);

-- dimission_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('dimission_type', '辞职', '辞职', 1),
('dimission_type', '辞退', '辞退', 2),
('dimission_type', '合同终止', '合同终止', 3);

-- evaluation_grade
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('evaluation_grade', '不合格', '不合格', 1),
('evaluation_grade', '合格', '合格', 2),
('evaluation_grade', '良好', '良好', 3),
('evaluation_grade', '优秀', '优秀', 4);

-- evaluation_result
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('evaluation_result', '按期转正', '按期转正', 1),
('evaluation_result', '不合格退回', '不合格退回', 2),
('evaluation_result', '延长试用期', '延长试用期', 3);

-- position_category
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('position_category', '管理', '管理', 1),
('position_category', '专业技术', '专业技术', 2),
('position_category', '工人', '工人', 3);

-- 将相关列改为 TEXT
ALTER TABLE professional_title ALTER COLUMN title_level TYPE TEXT;
ALTER TABLE reward_punishment ALTER COLUMN rp_type TYPE TEXT;
ALTER TABLE parttime ALTER COLUMN unit_type TYPE TEXT;
ALTER TABLE contract ALTER COLUMN contract_status TYPE TEXT;
ALTER TABLE dimission_record ALTER COLUMN dimission_type TYPE TEXT;
ALTER TABLE probation_evaluation ALTER COLUMN evaluation_grade TYPE TEXT;
ALTER TABLE probation_evaluation ALTER COLUMN evaluation_result TYPE TEXT;
ALTER TABLE retirement_confirm ALTER COLUMN position_category TYPE TEXT;
