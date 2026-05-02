-- 公司基本信息表
CREATE TABLE IF NOT EXISTS company_basic_info (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_full_name TEXT NOT NULL,
    company_short_name TEXT NOT NULL,
    company_level TEXT NOT NULL CHECK (company_level IN ('集团本级', '一级子公司', '二级子公司')),
    parent_company_id UUID REFERENCES company_basic_info(id) ON DELETE SET NULL,
    registered_capital NUMERIC,
    establishment_date DATE,
    credit_rating TEXT,
    main_business TEXT,
    status TEXT NOT NULL DEFAULT '正常' CHECK (status IN ('正常', '注销', '合并中')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 机构信息表
CREATE TABLE IF NOT EXISTS department_info (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES company_basic_info(id) ON DELETE CASCADE,
    department_name TEXT NOT NULL,
    department_type TEXT NOT NULL,
    parent_department_id UUID REFERENCES department_info(id) ON DELETE SET NULL,
    head_person TEXT,
    contact_phone TEXT,
    staffing_quota INTEGER NOT NULL DEFAULT 0,
    actual_staff_count INTEGER NOT NULL DEFAULT 0,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 岗位设置表
CREATE TABLE IF NOT EXISTS position_setup (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_id UUID NOT NULL REFERENCES department_info(id) ON DELETE CASCADE,
    position_name TEXT NOT NULL,
    position_level TEXT NOT NULL CHECK (position_level IN ('中层正职', '中层副职', '普通员工')),
    position_nature TEXT NOT NULL CHECK (position_nature IN ('管理岗', '技术岗', '工勤岗')),
    staffing_quota INTEGER NOT NULL DEFAULT 0,
    is_key_position BOOLEAN NOT NULL DEFAULT false,
    job_responsibility TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 职能职责说明书表
CREATE TABLE IF NOT EXISTS function_responsibility (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    associated_object_type TEXT NOT NULL CHECK (associated_object_type IN ('机构', '岗位')),
    associated_object_id UUID NOT NULL,
    function_level TEXT NOT NULL CHECK (function_level IN ('一级', '二级', '三级')),
    function_name TEXT NOT NULL,
    function_description TEXT NOT NULL,
    parent_function_id UUID REFERENCES function_responsibility(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE company_basic_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE department_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE position_setup ENABLE ROW LEVEL SECURITY;
ALTER TABLE function_responsibility ENABLE ROW LEVEL SECURITY;

-- Add policies for company_basic_info
CREATE POLICY "Enable read access for authenticated users" ON company_basic_info
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users" ON company_basic_info
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON company_basic_info
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Enable delete for authenticated users" ON company_basic_info
    FOR DELETE TO authenticated USING (true);

-- Add policies for department_info
CREATE POLICY "Enable read access for authenticated users" ON department_info
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users" ON department_info
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON department_info
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Enable delete for authenticated users" ON department_info
    FOR DELETE TO authenticated USING (true);

-- Add policies for position_setup
CREATE POLICY "Enable read access for authenticated users" ON position_setup
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users" ON position_setup
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON position_setup
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Enable delete for authenticated users" ON position_setup
    FOR DELETE TO authenticated USING (true);

-- Add policies for function_responsibility
CREATE POLICY "Enable read access for authenticated users" ON function_responsibility
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users" ON function_responsibility
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON function_responsibility
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Enable delete for authenticated users" ON function_responsibility
    FOR DELETE TO authenticated USING (true);

-- Create indexes for better performance
CREATE INDEX idx_company_parent ON company_basic_info(parent_company_id);
CREATE INDEX idx_department_company ON department_info(company_id);
CREATE INDEX idx_department_parent ON department_info(parent_department_id);
CREATE INDEX idx_position_department ON position_setup(department_id);
CREATE INDEX idx_function_parent ON function_responsibility(parent_function_id);
CREATE INDEX idx_function_associated ON function_responsibility(associated_object_type, associated_object_id);
