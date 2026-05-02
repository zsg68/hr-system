CREATE OR REPLACE FUNCTION search_person_ids(search_keyword TEXT)
RETURNS TABLE(person_id UUID) AS $$
BEGIN
    RETURN QUERY
    -- 1. 搜索人员主表
    SELECT id FROM person
    WHERE 
        name ILIKE '%' || search_keyword || '%' OR
        id_card ILIKE '%' || search_keyword || '%' OR
        mobile_phone ILIKE '%' || search_keyword || '%' OR
        department ILIKE '%' || search_keyword || '%' OR
        current_position ILIKE '%' || search_keyword || '%' OR
        native_place ILIKE '%' || search_keyword || '%' OR
        household_address ILIKE '%' || search_keyword || '%' OR
        company_name ILIKE '%' || search_keyword || '%'
    
    UNION
    
    -- 2. 搜索教育经历
    SELECT education.person_id FROM education
    WHERE 
        school ILIKE '%' || search_keyword || '%' OR
        major ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 3. 搜索工作经历
    SELECT work_experience.person_id FROM work_experience
    WHERE 
        company ILIKE '%' || search_keyword || '%' OR
        position ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 4. 搜索专业技术职称
    SELECT professional_title.person_id FROM professional_title
    WHERE 
        title_name ILIKE '%' || search_keyword || '%' OR
        major ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 5. 搜索注册执业资格
    SELECT registration_qualification.person_id FROM registration_qualification
    WHERE 
        certificate_name ILIKE '%' || search_keyword || '%' OR
        major ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 6. 搜索职业资格
    SELECT vocational_qualification.person_id FROM vocational_qualification
    WHERE 
        certificate_name ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 7. 搜索奖惩信息
    SELECT reward_punishment.person_id FROM reward_punishment
    WHERE 
        rp_item ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 8. 搜索家庭成员
    SELECT family_member.person_id FROM family_member
    WHERE 
        member_name ILIKE '%' || search_keyword || '%' OR
        work_or_study_unit ILIKE '%' || search_keyword || '%' OR
        position ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 9. 搜索兼职情况
    SELECT parttime.person_id FROM parttime
    WHERE 
        parttime_company ILIKE '%' || search_keyword || '%' OR
        parttime_position ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 10. 搜索劳动合同
    SELECT contract.person_id FROM contract
    WHERE 
        contract_number ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 11. 搜索护照/证件
    SELECT passport.person_id FROM passport
    WHERE 
        document_number ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 12. 搜索借调记录
    SELECT secondment_record.person_id FROM secondment_record
    WHERE 
        to_company ILIKE '%' || search_keyword || '%' OR
        to_department ILIKE '%' || search_keyword || '%'
        
    UNION
    
    -- 13. 搜索职务变动记录
    SELECT position_change.person_id FROM position_change
    WHERE 
        to_position ILIKE '%' || search_keyword || '%' OR
        to_department ILIKE '%' || search_keyword || '%';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;