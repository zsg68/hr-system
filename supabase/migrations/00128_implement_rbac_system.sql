-- Create sys_role table
CREATE TABLE IF NOT EXISTS sys_role (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create sys_permission table
CREATE TABLE IF NOT EXISTS sys_permission (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create sys_menu table
CREATE TABLE IF NOT EXISTS sys_menu (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id UUID REFERENCES sys_menu(id),
    title TEXT NOT NULL,
    path TEXT,
    icon TEXT,
    sort_order INTEGER DEFAULT 0,
    component TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Join tables
CREATE TABLE IF NOT EXISTS sys_role_permission (
    role_id UUID REFERENCES sys_role(id) ON DELETE CASCADE,
    permission_id UUID REFERENCES sys_permission(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS sys_role_menu (
    role_id UUID REFERENCES sys_role(id) ON DELETE CASCADE,
    menu_id UUID REFERENCES sys_menu(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, menu_id)
);

-- Initial data for roles
INSERT INTO sys_role (name, code, description) VALUES
('系统管理员', 'system_admin', '拥有系统最高权限'),
('集团人事管理员', 'group_hr_admin', '负责集团全员的人事管理'),
('子公司人事专员', 'company_hr_staff', '负责所在子公司的员工档案维护'),
('部门负责人', 'department_head', '查看所属部门的人员基本信息'),
('员工本人', 'employee', '查看及维护个人档案信息')
ON CONFLICT (code) DO NOTHING;

-- Initial permissions (example)
INSERT INTO sys_permission (name, code, category) VALUES
('用户查看', 'sys:user:view', '系统管理'),
('用户管理', 'sys:user:manage', '系统管理'),
('角色查看', 'sys:role:view', '系统管理'),
('角色管理', 'sys:role:manage', '系统管理'),
('菜单查看', 'sys:menu:view', '系统管理'),
('菜单管理', 'sys:menu:manage', '系统管理'),
('人事查看', 'person:view', '人事管理'),
('人事管理', 'person:manage', '人事管理')
ON CONFLICT (code) DO NOTHING;

-- Map permissions to roles (simplified)
INSERT INTO sys_role_permission (role_id, permission_id)
SELECT r.id, p.id FROM sys_role r, sys_permission p
WHERE r.code = 'system_admin'
ON CONFLICT DO NOTHING;

-- Function to get subordinate companies
CREATE OR REPLACE FUNCTION get_subordinate_companies(company_id_val UUID)
RETURNS TABLE (id UUID, company_full_name TEXT) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE sub_companies AS (
        SELECT c.id, c.company_full_name
        FROM company_basic_info c
        WHERE c.id = company_id_val
        UNION ALL
        SELECT c.id, c.company_full_name
        FROM company_basic_info c
        JOIN sub_companies sc ON c.parent_company_id = sc.id
    )
    SELECT * FROM sub_companies;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get subordinate company names
CREATE OR REPLACE FUNCTION get_subordinate_company_names(company_name_val TEXT)
RETURNS TEXT[] AS $$
DECLARE
    root_id UUID;
BEGIN
    SELECT id INTO root_id FROM company_basic_info WHERE company_full_name = company_name_val;
    
    IF root_id IS NULL THEN
        RETURN ARRAY[company_name_val];
    END IF;

    RETURN ARRAY(
        WITH RECURSIVE sub_companies AS (
            SELECT c.id, c.company_full_name
            FROM company_basic_info c
            WHERE c.id = root_id
            UNION ALL
            SELECT c.id, c.company_full_name
            FROM company_basic_info c
            JOIN sub_companies sc ON c.parent_company_id = sc.id
        )
        SELECT company_full_name FROM sub_companies
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS for RBAC tables
ALTER TABLE sys_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_permission ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_role_permission ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_role_menu ENABLE ROW LEVEL SECURITY;

-- Basic policies
CREATE POLICY "Public read sys_role" ON sys_role FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read sys_permission" ON sys_permission FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read sys_menu" ON sys_menu FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read sys_role_permission" ON sys_role_permission FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read sys_role_menu" ON sys_role_menu FOR SELECT TO authenticated USING (true);

-- Admin write policies (example)
CREATE POLICY "Admin write sys_role" ON sys_role FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'system_admin')
);
-- ... similar for others
