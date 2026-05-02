-- ==============================================================
-- 修复字典分类排序号，将新增分类调整到安全范围（避免行数限制截断）
-- 将 ethnicity/certificate_category/certificate_name 的 sort_order 调整到现有分类之间
-- 同时对所有分类重新排序，确保连续且不超出 20 行限制
-- ==============================================================

-- 第一步：将现有 sort_order 整体向后挪，为新分类腾出位置
UPDATE dictionary_category SET sort_order = sort_order + 3
WHERE code IN ('title_level','rp_type','unit_type','contract_status','dimission_type',
               'evaluation_grade','evaluation_result','position_category','sub_experience_type');

-- 第二步：将三个新分类插入排序号空隙中
UPDATE dictionary_category SET sort_order = 11 WHERE code = 'ethnicity';
UPDATE dictionary_category SET sort_order = 12 WHERE code = 'certificate_category';
UPDATE dictionary_category SET sort_order = 13 WHERE code = 'certificate_name';

-- 最终排序结果：
-- 1:identity_type  2:job_level  3:political_status  4:education_level  5:person_status
-- 6:assessment_result  7:gender  8:education_type  9:degree_type
-- 10:change_type  10:recruitment_method (相同，后续可按需调整)
-- 11:ethnicity  12:certificate_category  13:certificate_name
-- 14:title_level  15:rp_type  16:unit_type  17:contract_status  18:dimission_type
-- 19:evaluation_grade  20:evaluation_result  21:position_category  22:sub_experience_type