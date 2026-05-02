-- Add recruitment_method to person table
ALTER TABLE person ADD COLUMN recruitment_method text;

-- Create dictionary category for 招录方式
INSERT INTO dictionary_category (name, code, sort_order) 
VALUES ('招录方式', 'recruitment_method', 10);

-- Insert items for 招录方式
INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active) VALUES
('recruitment_method', '划转调入', '划转调入', 1, true),
('recruitment_method', '统一招聘', '统一招聘', 2, true),
('recruitment_method', '自主招聘', '自主招聘', 3, true),
('recruitment_method', '退伍安置', '退伍安置', 4, true);
