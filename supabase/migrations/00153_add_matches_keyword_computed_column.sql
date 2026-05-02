CREATE OR REPLACE FUNCTION matches_keyword(p person, search_keyword text)
RETURNS boolean AS $$
BEGIN
    -- 1. 搜索人员主表
    IF p.name ILIKE '%' || search_keyword || '%' OR
       p.id_card ILIKE '%' || search_keyword || '%' OR
       p.mobile_phone ILIKE '%' || search_keyword || '%' OR
       p.department ILIKE '%' || search_keyword || '%' OR
       p.current_position ILIKE '%' || search_keyword || '%' OR
       p.native_place ILIKE '%' || search_keyword || '%' OR
       p.household_address ILIKE '%' || search_keyword || '%' OR
       p.company_name ILIKE '%' || search_keyword || '%' THEN
        RETURN TRUE;
    END IF;

    -- 2. 搜索教育经历
    IF EXISTS (SELECT 1 FROM education WHERE person_id = p.id AND (school ILIKE '%' || search_keyword || '%' OR major ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 3. 搜索工作经历
    IF EXISTS (SELECT 1 FROM work_experience WHERE person_id = p.id AND (company ILIKE '%' || search_keyword || '%' OR position ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 4. 搜索专业技术职称
    IF EXISTS (SELECT 1 FROM professional_title WHERE person_id = p.id AND (title_name ILIKE '%' || search_keyword || '%' OR major ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 5. 搜索注册执业资格
    IF EXISTS (SELECT 1 FROM registration_qualification WHERE person_id = p.id AND (certificate_name ILIKE '%' || search_keyword || '%' OR major ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 6. 搜索职业资格
    IF EXISTS (SELECT 1 FROM vocational_qualification WHERE person_id = p.id AND (certificate_name ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 7. 搜索奖惩信息
    IF EXISTS (SELECT 1 FROM reward_punishment WHERE person_id = p.id AND (rp_item ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 8. 搜索家庭成员
    IF EXISTS (SELECT 1 FROM family_member WHERE person_id = p.id AND (member_name ILIKE '%' || search_keyword || '%' OR work_or_study_unit ILIKE '%' || search_keyword || '%' OR position ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 9. 搜索兼职情况
    IF EXISTS (SELECT 1 FROM parttime WHERE person_id = p.id AND (parttime_company ILIKE '%' || search_keyword || '%' OR parttime_position ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 10. 搜索劳动合同
    IF EXISTS (SELECT 1 FROM contract WHERE person_id = p.id AND (contract_number ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 11. 搜索护照/证件
    IF EXISTS (SELECT 1 FROM passport WHERE person_id = p.id AND (document_number ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 12. 搜索借调记录
    IF EXISTS (SELECT 1 FROM secondment_record WHERE person_id = p.id AND (to_company ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    -- 13. 搜索职务变动记录
    IF EXISTS (SELECT 1 FROM position_change WHERE person_id = p.id AND (to_position ILIKE '%' || search_keyword || '%' OR to_department ILIKE '%' || search_keyword || '%')) THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql STABLE;
