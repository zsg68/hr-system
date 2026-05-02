-- 1. 完善人员信息表
ALTER TABLE person ADD COLUMN IF NOT EXISTS is_only_child BOOLEAN DEFAULT FALSE;
ALTER TABLE person ADD COLUMN IF NOT EXISTS total_work_years DECIMAL(5,1) DEFAULT 0;

-- 2. 假期配置表
CREATE TABLE IF NOT EXISTS leave_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type_key TEXT NOT NULL UNIQUE, -- 如 annual_leave, marriage, maternity
    quota_type TEXT NOT NULL, -- annual_limit, once, unlimited
    is_cumulative BOOLEAN DEFAULT FALSE, -- 是否跨年累计（本需求暂不累计，但预留）
    formula TEXT, -- 计算公式或说明
    default_days DECIMAL(6,1) DEFAULT 0,
    requires_attachment BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 假期额度表
CREATE TABLE IF NOT EXISTS leave_quota (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID REFERENCES person(id) ON DELETE CASCADE,
    year INT NOT NULL,
    leave_type TEXT NOT NULL, -- 关联 leave_config.type_key
    total_days DECIMAL(6,1) DEFAULT 0,
    used_days DECIMAL(6,1) DEFAULT 0,
    remaining_days DECIMAL(6,1) GENERATED ALWAYS AS (total_days - used_days) STORED,
    remark TEXT,
    last_modified TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(person_id, year, leave_type)
);

-- 4. 假期核销记录表 (关联已有的 leave_clearance 或者作为独立记录)
-- 为了符合文档，我们新建一个 leave_record 表，并支持关联 leave_clearance
CREATE TABLE IF NOT EXISTS leave_record (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID REFERENCES person(id) ON DELETE CASCADE,
    leave_type TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    actual_days DECIMAL(6,1) NOT NULL,
    write_off_no TEXT, -- 核销单号
    proof_attachment TEXT, -- 附件URL
    is_overproof BOOLEAN DEFAULT FALSE,
    overproof_reason TEXT,
    operator_id UUID REFERENCES auth.users(id),
    register_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    remark TEXT,
    leave_clearance_id UUID REFERENCES leave_clearance(id) ON DELETE SET NULL
);

-- 5. 操作日志表
CREATE TABLE IF NOT EXISTS leave_op_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    operation_type TEXT NOT NULL, -- 额度调整/核销登记/删除
    target_table TEXT NOT NULL,
    target_id UUID NOT NULL,
    before_value JSONB,
    after_value JSONB,
    operator_id UUID REFERENCES auth.users(id),
    operate_time TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. 初始化基础假期配置
INSERT INTO leave_config (name, type_key, quota_type, formula, default_days, requires_attachment) VALUES
('年休假', 'annual_leave', 'annual_limit', '根据累计工龄计算', 0, FALSE),
('独生子女父母陪护假', 'parent_care', 'annual_limit', '5天/年', 5, TRUE),
('婚假', 'marriage', 'once', '13天', 13, TRUE),
('产假', 'maternity', 'once', '基础98+延长60/90+难产15+多胞胎', 158, TRUE),
('陪产假', 'paternity', 'once', '15天', 15, TRUE),
('丧假', 'bereavement', 'once', '3天+路程假', 3, TRUE),
('工伤假', 'work_injury', 'unlimited', '按需', 0, TRUE),
('病假', 'sick_leave', 'unlimited', '无上限', 0, TRUE),
('事假', 'personal_leave', 'unlimited', '无上限', 0, FALSE)
ON CONFLICT (type_key) DO NOTHING;

-- 7. 开启 RLS (根据项目惯例，先不加复杂权限，或者简单开启)
ALTER TABLE leave_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_quota ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_op_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on leave_config" ON leave_config FOR ALL USING (true);
CREATE POLICY "Allow all on leave_quota" ON leave_quota FOR ALL USING (true);
CREATE POLICY "Allow all on leave_record" ON leave_record FOR ALL USING (true);
CREATE POLICY "Allow all on leave_op_log" ON leave_op_log FOR ALL USING (true);
