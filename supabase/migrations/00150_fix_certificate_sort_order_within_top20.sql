-- ===========================================================================
-- 终极整合修复：将证书/民族分类放在 sort_order ≤ 13 的安全位置
-- 无论 00145-00149 之前是否成功，本次均可生效
-- ===========================================================================

-- 步骤1：将 title_level 等推到 14-22 腾出 11-13 给新分类
UPDATE dictionary_category SET sort_order = 14 WHERE code = 'title_level';
UPDATE dictionary_category SET sort_order = 15 WHERE code = 'rp_type';
UPDATE dictionary_category SET sort_order = 16 WHERE code = 'unit_type';
UPDATE dictionary_category SET sort_order = 17 WHERE code = 'contract_status';
UPDATE dictionary_category SET sort_order = 18 WHERE code = 'dimission_type';
UPDATE dictionary_category SET sort_order = 19 WHERE code = 'evaluation_grade';
UPDATE dictionary_category SET sort_order = 20 WHERE code = 'evaluation_result';
UPDATE dictionary_category SET sort_order = 21 WHERE code = 'position_category';
UPDATE dictionary_category SET sort_order = 22 WHERE code = 'sub_experience_type';
UPDATE dictionary_category SET sort_order = 23 WHERE code = 'recruitment_method';

-- 步骤2：UPSERT 三个分类到安全位置（sort_order ≤ 13，在任何合理行限内）
INSERT INTO dictionary_category (name, code, sort_order)
VALUES
  ('民族',     'ethnicity',            11),
  ('证书类别', 'certificate_category', 12),
  ('证书名称', 'certificate_name',     13)
ON CONFLICT (code) DO UPDATE SET
  name       = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order;

-- 步骤3：UPSERT 证书类别字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_category', '职称',       '职称',       1, true),
  ('certificate_category', '职业资格',   '职业资格',   2, true),
  ('certificate_category', '注册类',     '注册类',     3, true),
  ('certificate_category', '岗位证书',   '岗位证书',   4, true),
  ('certificate_category', '技能等级',   '技能等级',   5, true),
  ('certificate_category', '学历学位',   '学历学位',   6, true),
  ('certificate_category', '其他',       '其他',       7, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active;

-- 步骤4：UPSERT 证书名称字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_name', '初级职称',         '初级职称',         1,  true),
  ('certificate_name', '中级职称',         '中级职称',         2,  true),
  ('certificate_name', '高级职称',         '高级职称',         3,  true),
  ('certificate_name', '正高级职称',       '正高级职称',       4,  true),
  ('certificate_name', '一级建造师',       '一级建造师',       5,  true),
  ('certificate_name', '二级建造师',       '二级建造师',       6,  true),
  ('certificate_name', '注册造价工程师',   '注册造价工程师',   7,  true),
  ('certificate_name', '注册结构工程师',   '注册结构工程师',   8,  true),
  ('certificate_name', '注册建筑师',       '注册建筑师',       9,  true),
  ('certificate_name', '注册监理工程师',   '注册监理工程师',   10, true),
  ('certificate_name', '注册安全工程师',   '注册安全工程师',   11, true),
  ('certificate_name', '注册会计师（CPA）','注册会计师（CPA）',12, true),
  ('certificate_name', '中级经济师',       '中级经济师',       13, true),
  ('certificate_name', '高级经济师',       '高级经济师',       14, true),
  ('certificate_name', '人力资源管理师',   '人力资源管理师',   15, true),
  ('certificate_name', '其他证书',         '其他证书',         16, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active;