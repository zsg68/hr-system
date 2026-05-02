-- 为 Dashboard 常用查询添加索引
CREATE INDEX IF NOT EXISTS idx_person_current_level ON public.person(current_level) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_person_group_join_date ON public.person(group_join_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_person_position_category ON public.person(position_category) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_person_technical_title ON public.person(professional_technical_title) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_person_dept_status ON public.person(department, person_status) WHERE deleted_at IS NULL;

-- 复合索引优化统计查询
CREATE INDEX IF NOT EXISTS idx_person_status_level ON public.person(person_status, current_level) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_person_status_company ON public.person(person_status, company_name) WHERE deleted_at IS NULL;
