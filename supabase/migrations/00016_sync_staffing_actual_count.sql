-- 1. 创建函数用于重新计算所有定编实际人数
CREATE OR REPLACE FUNCTION public.recalculate_all_staffing_counts()
RETURNS void AS $$
BEGIN
    -- 先将所有实际人数归零
    UPDATE org_dept_position SET actual_count = 0;

    -- 根据 person 表在职人员重新统计
    WITH staffing_stats AS (
        SELECT 
            company_name, 
            department, 
            current_position, 
            COUNT(*) as in_post_count
        FROM person
        WHERE person_status = '在职' 
          AND deleted_at IS NULL
        GROUP BY company_name, department, current_position
    )
    UPDATE org_dept_position odp
    SET actual_count = ss.in_post_count
    FROM staffing_stats ss
    WHERE odp.org_name = ss.company_name
      AND odp.dept_name = ss.department
      AND odp.position_name = ss.current_position;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. 创建人员变动触发定编更新的函数
CREATE OR REPLACE FUNCTION public.handle_person_staffing_change()
RETURNS TRIGGER AS $$
DECLARE
    old_active BOOLEAN;
    new_active BOOLEAN;
BEGIN
    -- 判断旧记录和新记录是否为在职状态
    old_active := (TG_OP <> 'INSERT' AND OLD.person_status = '在职' AND OLD.deleted_at IS NULL);
    new_active := (TG_OP <> 'DELETE' AND NEW.person_status = '在职' AND NEW.deleted_at IS NULL);

    -- 场景 A：插入新在职员工
    IF (TG_OP = 'INSERT' AND new_active) THEN
        UPDATE org_dept_position 
        SET actual_count = actual_count + 1
        WHERE org_name = NEW.company_name 
          AND dept_name = NEW.department 
          AND position_name = NEW.current_position;
    
    -- 场景 B：删除员工（硬删除）
    ELSIF (TG_OP = 'DELETE' AND old_active) THEN
        UPDATE org_dept_position 
        SET actual_count = actual_count - 1
        WHERE org_name = OLD.company_name 
          AND dept_name = OLD.department 
          AND position_name = OLD.current_position;

    -- 场景 C：更新员工信息
    ELSIF (TG_OP = 'UPDATE') THEN
        -- 如果之前不在职，现在在职 -> 加 1
        IF (NOT old_active AND new_active) THEN
            UPDATE org_dept_position 
            SET actual_count = actual_count + 1
            WHERE org_name = NEW.company_name 
              AND dept_name = NEW.department 
              AND position_name = NEW.current_position;
        
        -- 如果之前在职，现在不在职（离职/软删除） -> 减 1
        ELSIF (old_active AND NOT new_active) THEN
            UPDATE org_dept_position 
            SET actual_count = actual_count - 1
            WHERE org_name = OLD.company_name 
              AND dept_name = OLD.department 
              AND position_name = OLD.current_position;
        
        -- 如果一直都在职，但岗位信息变了 -> 旧岗位减 1，新岗位加 1
        ELSIF (old_active AND new_active AND (
            OLD.company_name IS DISTINCT FROM NEW.company_name OR 
            OLD.department IS DISTINCT FROM NEW.department OR 
            OLD.current_position IS DISTINCT FROM NEW.current_position
        )) THEN
            -- 减去旧岗位
            UPDATE org_dept_position 
            SET actual_count = actual_count - 1
            WHERE org_name = OLD.company_name 
              AND dept_name = OLD.department 
              AND position_name = OLD.current_position;
            
            -- 增加新岗位
            UPDATE org_dept_position 
            SET actual_count = actual_count + 1
            WHERE org_name = NEW.company_name 
              AND dept_name = NEW.department 
              AND position_name = NEW.current_position;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. 给 person 表添加触发器
DROP TRIGGER IF EXISTS trg_person_staffing_change ON person;
CREATE TRIGGER trg_person_staffing_change
AFTER INSERT OR UPDATE OR DELETE ON person
FOR EACH ROW EXECUTE FUNCTION public.handle_person_staffing_change();

-- 4. 执行一次初始同步
SELECT public.recalculate_all_staffing_counts();
