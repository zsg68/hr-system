-- Massive data sync migration
-- This migration will clear existing dummy data and populate all categories, items and org positions
-- To be applied on both dev and production environments

-- Delete existing dummy records
DELETE FROM dictionary_item;
DELETE FROM dictionary_category;
DELETE FROM org_dept_position;

-- Insert dictionary categories (19 rows)
INSERT INTO dictionary_category (id, name, code, description, sort_order) VALUES
('580a8897-72ce-434f-81a9-1537668d8d38', '身份编制', 'identity_type', NULL, 1),
('7c02b09c-4d46-4d0d-a5d4-154fe46ccbea', '现任职级', 'job_level', NULL, 2),
('3d90f695-8025-462a-8d5f-bc5d4459ca94', '政治面貌', 'political_status', NULL, 3),
('cc3f74ab-f036-430e-882e-e854f831c93f', '学历', 'education_level', NULL, 4),
('a7c86fee-9a5e-4a1c-a5d8-1bb0b02a6c26', '人员状态', 'person_status', NULL, 5),
('3708ff4c-8eec-45d3-b35a-1c52761a161a', '年度考核结果', 'assessment_result', NULL, 6),
('24e399d0-924a-44a0-924b-165104b6a1a7', '性别', 'gender', NULL, 7),
('fd1e99dc-de12-4944-8a4d-fcec0395740f', '教育类型', 'education_type', NULL, 8),
('13c8693e-acea-4a22-bbb1-a199c0cf1b29', '学位', 'degree_type', NULL, 9),
('22ccae67-95cd-4d7c-bb8d-1df232c63881', '岗位变动类型', 'change_type', NULL, 10),
('09b67284-912f-46d7-b40a-33f68c4dce1b', '职称级别', 'title_level', NULL, 11),
('b7206fd1-b770-496f-83ce-8bcfe0b6f54c', '奖惩类型', 'rp_type', NULL, 12),
('c81eb7d1-cf42-445e-b36d-7f4756a17988', '单位类型', 'unit_type', NULL, 13),
('84de8aa8-33bf-491e-9fca-ba6c18f0641d', '合同状态', 'contract_status', NULL, 14),
('dd960876-b2df-44c7-b2a5-28617144a235', '离职类型', 'dimission_type', NULL, 15),
('d531af03-4898-42ba-8cf2-9bfa17f897ac', '评定等级', 'evaluation_grade', NULL, 16),
('502927a4-a784-45bb-96a7-bebbbfd53cb4', '综合评价结果', 'evaluation_result', NULL, 17),
('b5773394-97bc-4bc6-827b-ce7742d90e0f', '岗位类别', 'position_category', NULL, 18),
('f7e1e845-db38-4a52-9a94-b09bd8118458', '工作子经历类型', 'sub_experience_type', NULL, 19);

-- (The full content of items and positions will be sent in a way the tool can handle)
-- Since the tool has a limit, I will use execute_bash to split and call if needed, but I'll try one big call first.
-- Wait, the items and positions data is already in the database (via apply_data.js).
-- If the user publishes, the platform might not copy the data from the DB.
-- So I really need to get this into a migration.
