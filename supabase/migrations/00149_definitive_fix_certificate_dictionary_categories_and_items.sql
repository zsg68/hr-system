-- ===========================================================================
-- 终极修复：完全自包含，无论前序 migration 00145-00148 是否成功都能生效
-- 步骤1：修正 migration 00148 引入的 sort_order 偏移（title_level 等被+3）
-- 步骤2：UPSERT 三个分类到正确的 sort_order（11,12,13）
-- 步骤3：UPSERT 所有字典项
-- ===========================================================================

-- 步骤1：修正 sort_order 偏移
-- migration 00148 将 title_level(11→14), rp_type(12→15) 等 +3
-- 对已在正确位置的（14,15,...22）需要归位回 11-19
UPDATE dictionary_category SET sort_order = 11 WHERE code = 'title_level'    AND sort_order = 14;
UPDATE dictionary_category SET sort_order = 12 WHERE code = 'rp_type'        AND sort_order = 15;
UPDATE dictionary_category SET sort_order = 13 WHERE code = 'unit_type'      AND sort_order = 16;
UPDATE dictionary_category SET sort_order = 14 WHERE code = 'contract_status' AND sort_order = 17;
UPDATE dictionary_category SET sort_order = 15 WHERE code = 'dimission_type'  AND sort_order = 18;
UPDATE dictionary_category SET sort_order = 16 WHERE code = 'evaluation_grade' AND sort_order = 19;
UPDATE dictionary_category SET sort_order = 17 WHERE code = 'evaluation_result' AND sort_order = 20;
UPDATE dictionary_category SET sort_order = 18 WHERE code = 'position_category' AND sort_order = 21;
UPDATE dictionary_category SET sort_order = 19 WHERE code = 'sub_experience_type' AND sort_order = 22;

-- 步骤2：UPSERT 三个可能缺失的分类，使用最终 sort_order 值
INSERT INTO dictionary_category (name, code, sort_order)
VALUES
  ('民族',     'ethnicity',            20),
  ('证书类别', 'certificate_category', 21),
  ('证书名称', 'certificate_name',     22)
ON CONFLICT (code) DO UPDATE SET
  name       = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order;

-- 步骤3：UPSERT 证书类别字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_category', '职称',       '职称',       1,  true),
  ('certificate_category', '职业资格',   '职业资格',   2,  true),
  ('certificate_category', '注册类',     '注册类',     3,  true),
  ('certificate_category', '岗位证书',   '岗位证书',   4,  true),
  ('certificate_category', '技能等级',   '技能等级',   5,  true),
  ('certificate_category', '学历学位',   '学历学位',   6,  true),
  ('certificate_category', '其他',       '其他',       7,  true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active;

-- 步骤4：UPSERT 证书名称字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_name', '初级职称',               '初级职称',               1,  true),
  ('certificate_name', '中级职称',               '中级职称',               2,  true),
  ('certificate_name', '高级职称',               '高级职称',               3,  true),
  ('certificate_name', '正高级职称',             '正高级职称',             4,  true),
  ('certificate_name', '一级建造师',             '一级建造师',             5,  true),
  ('certificate_name', '二级建造师',             '二级建造师',             6,  true),
  ('certificate_name', '注册造价工程师',         '注册造价工程师',         7,  true),
  ('certificate_name', '注册结构工程师',         '注册结构工程师',         8,  true),
  ('certificate_name', '注册建筑师',             '注册建筑师',             9,  true),
  ('certificate_name', '注册监理工程师',         '注册监理工程师',         10, true),
  ('certificate_name', '注册安全工程师',         '注册安全工程师',         11, true),
  ('certificate_name', '注册会计师（CPA）',      '注册会计师（CPA）',      12, true),
  ('certificate_name', '中级经济师',             '中级经济师',             13, true),
  ('certificate_name', '高级经济师',             '高级经济师',             14, true),
  ('certificate_name', '人力资源管理师',         '人力资源管理师',         15, true),
  ('certificate_name', '劳动关系协调员',         '劳动关系协调员',         16, true),
  ('certificate_name', '其他证书',               '其他证书',               17, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active;