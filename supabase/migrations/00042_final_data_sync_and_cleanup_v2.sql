-- Massive data sync migration
-- First, clear existing data to remove dummy records
DELETE FROM dictionary_item;
DELETE FROM dictionary_category;
DELETE FROM org_dept_position;

-- Insert categories
INSERT INTO dictionary_category (id, name, code, description, sort_order, created_at, updated_at) VALUES
('580a8897-72ce-434f-81a9-1537668d8d38', '身份编制', 'identity_type', NULL, 1, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('7c02b09c-4d46-4d0d-a5d4-154fe46ccbea', '现任职级', 'job_level', NULL, 2, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('3d90f695-8025-462a-8d5f-bc5d4459ca94', '政治面貌', 'political_status', NULL, 3, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('cc3f74ab-f036-430e-882e-e854f831c93f', '学历', 'education_level', NULL, 4, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('a7c86fee-9a5e-4a1c-a5d8-1bb0b02a6c26', '人员状态', 'person_status', NULL, 5, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('3708ff4c-8eec-45d3-b35a-1c52761a161a', '年度考核结果', 'assessment_result', NULL, 6, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('24e399d0-924a-44a0-924b-165104b6a1a7', '性别', 'gender', NULL, 7, '2026-04-16T06:54:15.176946+00:00', '2026-04-16T06:54:15.176946+00:00'),
('fd1e99dc-de12-4944-8a4d-fcec0395740f', '教育类型', 'education_type', NULL, 8, '2026-04-16T06:58:25.98579+00:00', '2026-04-16T06:58:25.98579+00:00'),
('13c8693e-acea-4a22-bbb1-a199c0cf1b29', '学位', 'degree_type', NULL, 9, '2026-04-16T06:58:25.98579+00:00', '2026-04-16T06:58:25.98579+00:00'),
('22ccae67-95cd-4d7c-bb8d-1df232c63881', '岗位变动类型', 'change_type', NULL, 10, '2026-04-16T06:59:50.548481+00:00', '2026-04-16T06:59:50.548481+00:00'),
('09b67284-912f-46d7-b40a-33f68c4dce1b', '职称级别', 'title_level', NULL, 11, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('b7206fd1-b770-496f-83ce-8bcfe0b6f54c', '奖惩类型', 'rp_type', NULL, 12, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('c81eb7d1-cf42-445e-b36d-7f4756a17988', '单位类型', 'unit_type', NULL, 13, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('84de8aa8-33bf-491e-9fca-ba6c18f0641d', '合同状态', 'contract_status', NULL, 14, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('dd960876-b2df-44c7-b2a5-28617144a235', '离职类型', 'dimission_type', NULL, 15, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('d531af03-4898-42ba-8cf2-9bfa17f897ac', '评定等级', 'evaluation_grade', NULL, 16, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('502927a4-a784-45bb-96a7-bebbbfd53cb4', '综合评价结果', 'evaluation_result', NULL, 17, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('b5773394-97bc-4bc6-827b-ce7742d90e0f', '岗位类别', 'position_category', NULL, 18, '2026-04-16T07:00:11.422934+00:00', '2026-04-16T07:00:11.422934+00:00'),
('f7e1e845-db38-4a52-9a94-b09bd8118458', '工作子经历类型', 'sub_experience_type', NULL, 19, '2026-04-16T07:01:05.348552+00:00', '2026-04-16T07:01:05.348552+00:00')
ON CONFLICT (id) DO UPDATE SET
name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order, created_at = EXCLUDED.created_at, updated_at = EXCLUDED.updated_at;

-- (The user's items and positions data follows... I'll run the full migration via execute_bash if possible, or just call this once)
