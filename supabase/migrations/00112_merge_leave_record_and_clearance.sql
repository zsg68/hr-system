-- 为 leave_record 增加来自 leave_clearance 的字段
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS reason TEXT;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS duration_hours NUMERIC;
ALTER TABLE leave_record ADD COLUMN IF NOT EXISTS is_cleared BOOLEAN DEFAULT FALSE;

-- 增加注释
COMMENT ON COLUMN leave_record.status IS '请假状态';
COMMENT ON COLUMN leave_record.reason IS '请假事由';
COMMENT ON COLUMN leave_record.duration_hours IS '请假时长（小时）';
COMMENT ON COLUMN leave_record.is_cleared IS '是否已销假';
