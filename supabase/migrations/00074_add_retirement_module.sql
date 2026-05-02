-- 退休预警记录表
CREATE TABLE retirement_alert (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid REFERENCES person(id) ON DELETE CASCADE,
  name text NOT NULL,
  gender text NOT NULL,
  department text,
  company_name text,
  birth_date date NOT NULL,
  retirement_date date NOT NULL,
  delay_months integer NOT NULL,
  retirement_age text NOT NULL,
  days_until_retirement integer NOT NULL,
  alert_level integer NOT NULL, -- 1: Red, 2: Yellow, 3: Blue, 0: None
  last_scanned_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- 退休预警配置表
CREATE TABLE retirement_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level1_threshold integer NOT NULL DEFAULT 30,
  level2_threshold integer NOT NULL DEFAULT 90,
  level3_threshold integer NOT NULL DEFAULT 180,
  scan_frequency text NOT NULL DEFAULT 'daily',
  is_auto_scan_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamp with time zone DEFAULT now()
);

-- 插入默认配置
INSERT INTO retirement_config (level1_threshold, level2_threshold, level3_threshold, scan_frequency, is_auto_scan_enabled)
VALUES (30, 90, 180, 'daily', true);

-- 为子公司人事专员、部门负责人等添加 RLS
ALTER TABLE retirement_alert ENABLE ROW LEVEL SECURITY;

CREATE POLICY "retirement_alert_select_policy" ON retirement_alert
FOR SELECT TO authenticated
USING (true); -- 权限逻辑在应用层过滤或细化

-- 统计视图用于看板
CREATE OR REPLACE VIEW retirement_alert_summary AS
SELECT 
  company_name,
  department,
  SUM(CASE WHEN alert_level = 1 THEN 1 ELSE 0 END) as red_alerts,
  SUM(CASE WHEN alert_level = 2 THEN 1 ELSE 0 END) as yellow_alerts,
  SUM(CASE WHEN alert_level = 3 THEN 1 ELSE 0 END) as blue_alerts,
  SUM(CASE WHEN date_trunc('month', retirement_date) = date_trunc('month', now()) THEN 1 ELSE 0 END) as current_month_retirees
FROM retirement_alert
GROUP BY company_name, department;
