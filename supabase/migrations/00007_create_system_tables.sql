-- 审批业务类型枚举
CREATE TYPE approval_business_type AS ENUM ('入职', '离职', '借调', '兼职', '薪酬调整', '试用期转正');

-- 审批状态枚举
CREATE TYPE approval_status AS ENUM ('待审批', '审批中', '已通过', '已拒绝');

-- 创建审批流程表
CREATE TABLE approval_flow (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  person_name text NOT NULL,
  business_type approval_business_type NOT NULL,
  business_id uuid NOT NULL,
  approval_status approval_status NOT NULL DEFAULT '待审批',
  current_node text,
  approval_history jsonb DEFAULT '[]'::jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_approval_flow_person ON approval_flow(person_id);
CREATE INDEX idx_approval_flow_status ON approval_flow(approval_status);
CREATE INDEX idx_approval_flow_business ON approval_flow(business_type);
CREATE TRIGGER approval_flow_updated_at BEFORE UPDATE ON approval_flow FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE approval_flow ENABLE ROW LEVEL SECURITY;

CREATE POLICY "管理员可以查看所有审批流程" ON approval_flow
  FOR SELECT TO authenticated USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'company_hr_staff'));

CREATE POLICY "管理员可以操作审批流程" ON approval_flow
  FOR ALL TO authenticated USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'company_hr_staff'));

-- 创建定编管理表
CREATE TABLE staffing_quota (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  department text NOT NULL,
  position_name text NOT NULL,
  quota_count int NOT NULL DEFAULT 0,
  current_count int NOT NULL DEFAULT 0,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_staffing_quota_company ON staffing_quota(company_name);
CREATE INDEX idx_staffing_quota_department ON staffing_quota(department);
CREATE TRIGGER staffing_quota_updated_at BEFORE UPDATE ON staffing_quota FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE staffing_quota ENABLE ROW LEVEL SECURITY;

CREATE POLICY "管理员可以查看所有定编" ON staffing_quota
  FOR SELECT TO authenticated USING (
    is_admin(auth.uid()) OR
    (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid()))
  );

CREATE POLICY "管理员可以操作定编" ON staffing_quota
  FOR ALL TO authenticated USING (
    is_admin(auth.uid()) OR
    (has_role(auth.uid(), 'company_hr_staff') AND company_name = get_user_company(auth.uid()))
  );

-- 操作类型枚举
CREATE TYPE operation_type AS ENUM ('新增', '修改', '删除', '导出', '导入');

-- 创建操作日志表
CREATE TABLE operation_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES profiles(id),
  operator_name text NOT NULL,
  operation_time timestamptz NOT NULL DEFAULT now(),
  ip_address text,
  operation_type operation_type NOT NULL,
  operation_object text NOT NULL,
  operation_detail text,
  person_id uuid,
  
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_operation_log_operator ON operation_log(operator_id);
CREATE INDEX idx_operation_log_time ON operation_log(operation_time);
CREATE INDEX idx_operation_log_type ON operation_log(operation_type);
CREATE INDEX idx_operation_log_person ON operation_log(person_id);

-- 操作日志只能插入和查询，不能修改和删除
ALTER TABLE operation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "所有认证用户可以插入日志" ON operation_log
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "管理员可以查看所有日志" ON operation_log
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- 自动删除90天前的日志
CREATE OR REPLACE FUNCTION delete_old_logs()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM operation_log WHERE operation_time < now() - interval '90 days';
END;
$$;

-- 创建备份记录表
CREATE TABLE backup_record (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_time timestamptz NOT NULL DEFAULT now(),
  backup_type text NOT NULL CHECK (backup_type IN ('自动备份', '手动备份')),
  file_size bigint,
  file_path text,
  operator_id uuid REFERENCES profiles(id),
  operator_name text,
  remarks text,
  
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_backup_record_time ON backup_record(backup_time);

ALTER TABLE backup_record ENABLE ROW LEVEL SECURITY;

CREATE POLICY "管理员可以查看所有备份记录" ON backup_record
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "管理员可以插入备份记录" ON backup_record
  FOR INSERT TO authenticated WITH CHECK (is_admin(auth.uid()));

-- 自动删除30天前的备份记录
CREATE OR REPLACE FUNCTION delete_old_backups()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM backup_record WHERE backup_time < now() - interval '30 days';
END;
$$;