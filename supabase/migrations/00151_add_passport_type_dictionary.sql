INSERT INTO dictionary_category (name, code, sort_order) 
VALUES ('出国证件名称', 'passport_type', 14);

INSERT INTO dictionary_item (category_code, label, value, sort_order, is_active)
VALUES 
('passport_type', '普通护照', '普通护照', 1, true),
('passport_type', '因公普通护照', '因公普通护照', 2, true),
('passport_type', '往来港澳通行证', '往来港澳通行证', 3, true),
('passport_type', '往来台湾通行证', '往来台湾通行证', 4, true);
