CREATE TABLE IF NOT EXISTS alert_rule (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category TEXT NOT NULL,
    name TEXT NOT NULL,
    trigger_condition TEXT, -- 存储 SQL 条件或表达式
    prompt_template TEXT, -- 预警提示模板
    is_enabled BOOLEAN DEFAULT true,
    is_builtin BOOLEAN DEFAULT false,
    config_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 插入默认规则
INSERT INTO alert_rule (category, name, trigger_condition, prompt_template, is_builtin, config_json)
VALUES 
('退休预警', '退休日期预警', 'days_until_retirement <= threshold', '员工 {name} 距离退休还有 {days} 天', true, '{"threshold": 180}'::jsonb),
('合同到期', '劳动合同到期预警', 'end_date <= current_date + interval ''90 days''', '员工 {name} 的合同将于 {date} 到期', true, '{"days": 90}'::jsonb),
('证书到期', '证书/资质到期预警', 'expiry_date <= current_date + interval ''90 days''', '员工 {name} 的 {cert_name} 将于 {date} 到期', true, '{"days": 90}'::jsonb),
('任期预警', '干部任期年限预警', 'tenure_years >= 3', '干部 {name} 任期已达 {years} 年，建议进行考核或轮岗', true, '{"threshold_years": 3}'::jsonb);

-- 启用 RLS
ALTER TABLE alert_rule ENABLE ROW LEVEL SECURITY;

-- 权限策略
CREATE POLICY "允许认证用户查看所有预警规则" ON alert_rule FOR SELECT TO authenticated USING (true);
CREATE POLICY "允许管理员管理预警规则" ON alert_rule FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('system_admin', 'group_hr_admin'))
);
