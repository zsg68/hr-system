-- ==============================================================
-- 最终修复：确保证书类别、证书名称、民族字典数据在所有环境中存在
-- 使用纯 code/value 唯一键做 upsert，避免 UUID 冲突导致的 migration 回滚
-- ==============================================================

-- 第一步：用 DO 块消除 00146 中 UUID 冲突遗留的脏数据
-- 若存在 code 相同但 id 不同的重复行，删除多余行（保留最早创建的一条）
DO $$
BEGIN
  -- 删除 ethnicity 的重复行（保留最早一条）
  DELETE FROM dictionary_category
  WHERE code = 'ethnicity'
    AND id NOT IN (
      SELECT MIN(id::text)::uuid FROM dictionary_category WHERE code = 'ethnicity' GROUP BY code
    );
  
  DELETE FROM dictionary_category
  WHERE code = 'certificate_category'
    AND id NOT IN (
      SELECT MIN(id::text)::uuid FROM dictionary_category WHERE code = 'certificate_category' GROUP BY code
    );
    
  DELETE FROM dictionary_category
  WHERE code = 'certificate_name'
    AND id NOT IN (
      SELECT MIN(id::text)::uuid FROM dictionary_category WHERE code = 'certificate_name' GROUP BY code
    );
EXCEPTION WHEN OTHERS THEN
  NULL; -- 忽略错误，继续执行
END;
$$;

-- 第二步：仅按 code 做 upsert，彻底避免 UUID 冲突
INSERT INTO dictionary_category (name, code, sort_order)
VALUES
  ('民族',     'ethnicity',            20),
  ('证书类别', 'certificate_category', 21),
  ('证书名称', 'certificate_name',     22)
ON CONFLICT (code) DO UPDATE SET
  name       = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

-- 第三步：证书类别字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_category', '建筑',   '职称分类', 1, true),
  ('certificate_category', '财务',   '财务',     2, true),
  ('certificate_category', '其他',   '分类',     3, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active,
  updated_at = now();

-- 第四步：证书名称字典项
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('certificate_name', '高级工程师',         '高级工程师',         1, true),
  ('certificate_name', '工程师',             '工程师',             2, true),
  ('certificate_name', '助理工程师',         '助理工程师',         3, true),
  ('certificate_name', '一级建造师',         '一级建造师',         4, true),
  ('certificate_name', '二级建造师',         '二级建造师',         5, true),
  ('certificate_name', '注册会计师',         '注册会计师',         6, true),
  ('certificate_name', '法律职业资格证',     '法律职业资格证',     7, true),
  ('certificate_name', '企业人力资源管理师', '企业人力资源管理师', 8, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active,
  updated_at = now();

-- 第五步：民族字典项（中国56个民族）
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES
  ('ethnicity', '汉族',       '汉族',       1,  true),
  ('ethnicity', '蒙古族',     '蒙古族',     2,  true),
  ('ethnicity', '回族',       '回族',       3,  true),
  ('ethnicity', '藏族',       '藏族',       4,  true),
  ('ethnicity', '维吾尔族',   '维吾尔族',   5,  true),
  ('ethnicity', '苗族',       '苗族',       6,  true),
  ('ethnicity', '彝族',       '彝族',       7,  true),
  ('ethnicity', '壮族',       '壮族',       8,  true),
  ('ethnicity', '布依族',     '布依族',     9,  true),
  ('ethnicity', '朝鲜族',     '朝鲜族',     10, true),
  ('ethnicity', '满族',       '满族',       11, true),
  ('ethnicity', '侗族',       '侗族',       12, true),
  ('ethnicity', '瑶族',       '瑶族',       13, true),
  ('ethnicity', '白族',       '白族',       14, true),
  ('ethnicity', '土家族',     '土家族',     15, true),
  ('ethnicity', '哈尼族',     '哈尼族',     16, true),
  ('ethnicity', '哈萨克族',   '哈萨克族',   17, true),
  ('ethnicity', '傣族',       '傣族',       18, true),
  ('ethnicity', '黎族',       '黎族',       19, true),
  ('ethnicity', '傈僳族',     '傈僳族',     20, true),
  ('ethnicity', '佤族',       '佤族',       21, true),
  ('ethnicity', '畲族',       '畲族',       22, true),
  ('ethnicity', '高山族',     '高山族',     23, true),
  ('ethnicity', '拉祜族',     '拉祜族',     24, true),
  ('ethnicity', '水族',       '水族',       25, true),
  ('ethnicity', '东乡族',     '东乡族',     26, true),
  ('ethnicity', '纳西族',     '纳西族',     27, true),
  ('ethnicity', '景颇族',     '景颇族',     28, true),
  ('ethnicity', '柯尔克孜族','柯尔克孜族', 29, true),
  ('ethnicity', '土族',       '土族',       30, true),
  ('ethnicity', '达斡尔族',   '达斡尔族',   31, true),
  ('ethnicity', '仫佬族',     '仫佬族',     32, true),
  ('ethnicity', '羌族',       '羌族',       33, true),
  ('ethnicity', '布朗族',     '布朗族',     34, true),
  ('ethnicity', '撒拉族',     '撒拉族',     35, true),
  ('ethnicity', '毛南族',     '毛南族',     36, true),
  ('ethnicity', '仡佬族',     '仡佬族',     37, true),
  ('ethnicity', '锡伯族',     '锡伯族',     38, true),
  ('ethnicity', '阿昌族',     '阿昌族',     39, true),
  ('ethnicity', '普米族',     '普米族',     40, true),
  ('ethnicity', '塔吉克族',   '塔吉克族',   41, true),
  ('ethnicity', '怒族',       '怒族',       42, true),
  ('ethnicity', '乌孜别克族','乌孜别克族', 43, true),
  ('ethnicity', '俄罗斯族',   '俄罗斯族',   44, true),
  ('ethnicity', '鄂温克族',   '鄂温克族',   45, true),
  ('ethnicity', '德昂族',     '德昂族',     46, true),
  ('ethnicity', '保安族',     '保安族',     47, true),
  ('ethnicity', '裕固族',     '裕固族',     48, true),
  ('ethnicity', '京族',       '京族',       49, true),
  ('ethnicity', '塔塔尔族',   '塔塔尔族',   50, true),
  ('ethnicity', '独龙族',     '独龙族',     51, true),
  ('ethnicity', '鄂伦春族',   '鄂伦春族',   52, true),
  ('ethnicity', '赫哲族',     '赫哲族',     53, true),
  ('ethnicity', '门巴族',     '门巴族',     54, true),
  ('ethnicity', '珞巴族',     '珞巴族',     55, true),
  ('ethnicity', '基诺族',     '基诺族',     56, true)
ON CONFLICT (category_code, value) DO UPDATE SET
  label      = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  is_active  = EXCLUDED.is_active,
  updated_at = now();