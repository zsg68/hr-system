-- Initial Menus
INSERT INTO sys_menu (id, title, path, icon, sort_order) VALUES
(uuid_generate_v4(), '工作台', '/', 'Home', 1),
(uuid_generate_v4(), '仪表盘', '/dashboard', 'Gauge', 2),
(uuid_generate_v4(), '人员管理', '/persons', 'Users', 3),
(uuid_generate_v4(), '薪酬管理', '/salary-budget', 'DollarSign', 4),
(uuid_generate_v4(), '会议管理', '/meetings', 'CheckSquare', 5),
(uuid_generate_v4(), '系统管理', '/system', 'Settings', 6)
ON CONFLICT DO NOTHING;

-- Map menus to admin role
INSERT INTO sys_role_menu (role_id, menu_id)
SELECT r.id, m.id FROM sys_role r, sys_menu m
WHERE r.code = 'system_admin'
ON CONFLICT DO NOTHING;
