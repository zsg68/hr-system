-- 修改假期配置表以适应详细规则显示
ALTER TABLE leave_config ADD COLUMN IF NOT EXISTS annual_limit_text TEXT;
ALTER TABLE leave_config ADD COLUMN IF NOT EXISTS period_type_text TEXT;
ALTER TABLE leave_config ADD COLUMN IF NOT EXISTS calculation_basis TEXT;

-- 更新现有数据以匹配参考图片
UPDATE leave_config SET 
    annual_limit_text = '5/10/15天', 
    period_type_text = '按自然年', 
    calculation_basis = '累计工作年限',
    quota_type = 'annual_limit'
WHERE type_key = 'annual_leave';

UPDATE leave_config SET 
    annual_limit_text = '5天/年', 
    period_type_text = '按自然年', 
    calculation_basis = '独生子女且父母年满60周岁住院',
    quota_type = 'annual_limit'
WHERE type_key = 'parent_care';

UPDATE leave_config SET 
    annual_limit_text = '13天', 
    period_type_text = '不累计', 
    calculation_basis = '结婚登记后12个月内',
    quota_type = 'once'
WHERE type_key = 'marriage';

UPDATE leave_config SET 
    annual_limit_text = '见公式', 
    period_type_text = '不累计', 
    calculation_basis = '生育孩次、难产、多胞胎',
    quota_type = 'once'
WHERE type_key = 'maternity';

UPDATE leave_config SET 
    annual_limit_text = '15天', 
    period_type_text = '不累计', 
    calculation_basis = '配偶生育',
    quota_type = 'once'
WHERE type_key = 'paternity';

UPDATE leave_config SET 
    annual_limit_text = '3天+路程假', 
    period_type_text = '不累计', 
    calculation_basis = '直系亲属死亡',
    quota_type = 'once'
WHERE type_key = 'bereavement';

UPDATE leave_config SET 
    annual_limit_text = '无固定上限', 
    period_type_text = '按次', 
    calculation_basis = '停工留薪期',
    quota_type = 'unlimited'
WHERE type_key = 'work_injury';

UPDATE leave_config SET 
    annual_limit_text = '无', 
    period_type_text = '按次', 
    calculation_basis = '需医院证明',
    quota_type = 'unlimited'
WHERE type_key = 'sick_leave';

UPDATE leave_config SET 
    annual_limit_text = '无', 
    period_type_text = '按次', 
    calculation_basis = '—',
    quota_type = 'unlimited'
WHERE type_key = 'personal_leave';
