-- 1. 创建字典分类表
CREATE TABLE IF NOT EXISTS dictionary_category (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. 创建字典项表
CREATE TABLE IF NOT EXISTS dictionary_item (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_code TEXT NOT NULL REFERENCES dictionary_category(code) ON UPDATE CASCADE ON DELETE CASCADE,
    label TEXT NOT NULL,
    value TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(category_code, value)
);

-- 3. 初始化字典分类
INSERT INTO dictionary_category (name, code, sort_order) VALUES
('身份编制', 'identity_type', 1),
('现任职级', 'job_level', 2),
('政治面貌', 'political_status', 3),
('学历', 'education_level', 4),
('人员状态', 'person_status', 5),
('年度考核结果', 'assessment_result', 6),
('性别', 'gender', 7);

-- 4. 初始化字典项 (根据之前的查询结果)
-- identity_type
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('identity_type', '原A类', '原A类', 1),
('identity_type', '原B类', '原B类', 2),
('identity_type', '合同制', '合同制', 3),
('identity_type', '市场化', '市场化', 4),
('identity_type', '劳务派遣', '劳务派遣', 5),
('identity_type', '项目用工', '项目用工', 6);

-- job_level
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('job_level', 'L1', 'L1', 1),
('job_level', 'L2', 'L2', 2),
('job_level', 'L3', 'L3', 3),
('job_level', 'L4', 'L4', 4),
('job_level', 'L5', 'L5', 5),
('job_level', 'L6', 'L6', 6),
('job_level', 'L7', 'L7', 7),
('job_level', 'L8', 'L8', 8),
('job_level', 'L9', 'L9', 9),
('job_level', '副股', '副股', 10);

-- political_status
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('political_status', '中共党员', '中共党员', 1),
('political_status', '共青团员', '共青团员', 2),
('political_status', '民主党派', '民主党派', 3),
('political_status', '群众', '群众', 4);

-- education_level
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('education_level', '博士', '博士', 1),
('education_level', '硕士', '硕士', 2),
('education_level', '本科', '本科', 3),
('education_level', '大专', '大专', 4),
('education_level', '中专', '中专', 5),
('education_level', '高中', '高中', 6),
('education_level', '初中', '初中', 7);

-- person_status
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('person_status', '在职', '在职', 1),
('person_status', '离职', '离职', 2),
('person_status', '退休', '退休', 3),
('person_status', '借调', '借调', 4);

-- assessment_result
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('assessment_result', '优秀', '优秀', 1),
('assessment_result', '合格', '合格', 2),
('assessment_result', '基本合格', '基本合格', 3),
('assessment_result', '不合格', '不合格', 4),
('assessment_result', '不定等次', '不定等次', 5);

-- gender
INSERT INTO dictionary_item (category_code, label, value, sort_order) VALUES
('gender', '男', '男', 1),
('gender', '女', '女', 2);

-- 5. 将主表中的枚举类型列改为 TEXT，以便动态扩展
ALTER TABLE person ALTER COLUMN identity_type TYPE TEXT;
ALTER TABLE person ALTER COLUMN current_level TYPE TEXT;
ALTER TABLE person ALTER COLUMN political_status TYPE TEXT;
ALTER TABLE person ALTER COLUMN full_time_education TYPE TEXT;
ALTER TABLE person ALTER COLUMN person_status TYPE TEXT;
ALTER TABLE annual_assessment ALTER COLUMN assessment_result TYPE TEXT;

-- 开启 RLS
ALTER TABLE dictionary_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE dictionary_item ENABLE ROW LEVEL SECURITY;

-- 创建策略：所有人可读，管理员可写
CREATE POLICY "Dictionary Categories are viewable by everyone" ON dictionary_category FOR SELECT USING (true);
CREATE POLICY "Dictionary Items are viewable by everyone" ON dictionary_item FOR SELECT USING (true);

-- 管理员操作函数
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
BEGIN
    RETURN (SELECT role FROM profiles WHERE id = auth.uid()) = '管理员';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE POLICY "Admins can manage dictionary categories" ON dictionary_category
    FOR ALL TO authenticated USING (is_admin());

CREATE POLICY "Admins can manage dictionary items" ON dictionary_item
    FOR ALL TO authenticated USING (is_admin());
