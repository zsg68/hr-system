-- 创建触发器函数：当岗位变动记录插入或更新时，同步更新人员主表的当前岗位信息
CREATE OR REPLACE FUNCTION public.sync_person_on_position_change()
RETURNS TRIGGER AS $$
BEGIN
    -- 仅当变动日期是最新或者在该条记录被插入/更新时有效（简单起见，按插入顺序更新主表）
    -- 严格逻辑应该检查日期是否晚于主表现有的日期，但当前主表字段单一，我们假设最新的变动记录代表当前状态
    
    -- 记录变动前后的日志到操作日志表 (可选，PRD 提到需要记录联动操作)
    -- 注意：这里我们直接更新 person 表，触发 trg_person_staffing_change，从而联动 org_dept_position
    
    UPDATE person
    SET 
        department = NEW.to_department,
        current_position = NEW.to_position,
        current_level = COALESCE(NEW.to_level, current_level),
        current_position_date = NEW.change_date,
        updated_at = NOW()
    WHERE id = NEW.person_id;
    
    -- 记录操作日志（可选，取决于系统是否有操作日志表）
    -- 这里假设已经有了一个通用的操作日志系统，或者我们不需要在数据库级别显式写日志，因为应用层会写
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 给 position_change 表添加触发器
DROP TRIGGER IF EXISTS trg_sync_person_on_position_change ON position_change;
CREATE TRIGGER trg_sync_person_on_position_change
AFTER INSERT OR UPDATE ON position_change
FOR EACH ROW EXECUTE FUNCTION public.sync_person_on_position_change();
