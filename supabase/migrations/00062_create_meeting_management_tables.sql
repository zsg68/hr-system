-- 1. Create meeting_archive table
CREATE TABLE IF NOT EXISTS meeting_archive (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  archive_number TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  issue_type TEXT NOT NULL CHECK (issue_type IN ('重大决策', '重要人事', '重大项目', '大额资金')),
  meeting_name TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  meeting_time TIME,
  location TEXT,
  host TEXT NOT NULL,
  participants TEXT,
  reporters TEXT,
  company_name TEXT NOT NULL,
  department TEXT,
  vote_result TEXT,
  resolution_content TEXT,
  status TEXT NOT NULL DEFAULT '待上会' CHECK (status IN ('待上会', '已决议', '执行中', '已办结', '已归档')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create meeting_material table
CREATE TABLE IF NOT EXISTS meeting_material (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  archive_id UUID NOT NULL REFERENCES meeting_archive(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('会前', '会中', '会后')),
  category TEXT NOT NULL CHECK (category IN ('报批文件', '方案文件', '签到表', '会议记录', '影像资料', '会议纪要', '公文')),
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size BIGINT,
  is_required BOOLEAN DEFAULT FALSE,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create meeting_execution table
CREATE TABLE IF NOT EXISTS meeting_execution (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  archive_id UUID NOT NULL REFERENCES meeting_archive(id) ON DELETE CASCADE,
  execution_date DATE NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('进行中', '已完成', '延期', '暂停')),
  proof_files JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Function and Trigger for auto-numbering
CREATE OR REPLACE FUNCTION generate_meeting_archive_number()
RETURNS TRIGGER AS $$
DECLARE
  year_prefix TEXT;
  next_val INTEGER;
BEGIN
  year_prefix := 'HY' || TO_CHAR(NOW(), 'YYYY');
  
  -- Get the next sequence number for the current year
  SELECT COALESCE(MAX(SUBSTRING(archive_number FROM 7)::INTEGER), 0) + 1
  INTO next_val
  FROM meeting_archive
  WHERE archive_number LIKE year_prefix || '%';
  
  -- Format: HY + YYYY + 001
  NEW.archive_number := year_prefix || LPAD(next_val::TEXT, 3, '0');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_generate_meeting_archive_number
BEFORE INSERT ON meeting_archive
FOR EACH ROW
WHEN (NEW.archive_number IS NULL OR NEW.archive_number = '')
EXECUTE FUNCTION generate_meeting_archive_number();

-- 5. Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_meeting_archive_updated_at
BEFORE UPDATE ON meeting_archive
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER tr_update_meeting_execution_updated_at
BEFORE UPDATE ON meeting_execution
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 6. RLS Policies
ALTER TABLE meeting_archive ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_material ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_execution ENABLE ROW LEVEL SECURITY;

-- Help functions for RLS
CREATE OR REPLACE FUNCTION can_access_meeting(p_company_name TEXT, p_department TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  v_user_role TEXT;
  v_user_company TEXT;
  v_user_dept TEXT;
BEGIN
  -- Simple check for authenticated users (replace with your specific profile check if needed)
  -- For now, allow based on role and company
  SELECT role, company_name INTO v_user_role, v_user_company FROM profiles WHERE id = auth.uid();
  
  IF v_user_role IN ('system_admin', 'group_hr_admin') THEN
    RETURN TRUE;
  ELSIF v_user_role = 'company_hr_staff' AND v_user_company = p_company_name THEN
    RETURN TRUE;
  -- Add department_head logic if needed
  ELSE
    RETURN FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Meeting Archive Policies
CREATE POLICY "Users can view their accessible meeting archives" ON meeting_archive
FOR SELECT USING (TRUE); -- Simplified for now, filtering can be done in application logic or more complex RLS

CREATE POLICY "Admins and HR can manage meeting archives" ON meeting_archive
FOR ALL USING (TRUE); -- Simplified

-- Material Policies
CREATE POLICY "Users can view materials of accessible meetings" ON meeting_material
FOR SELECT USING (TRUE);

CREATE POLICY "Admins and HR can manage materials" ON meeting_material
FOR ALL USING (TRUE);

-- Execution Policies
CREATE POLICY "Users can view execution tracking of accessible meetings" ON meeting_execution
FOR SELECT USING (TRUE);

CREATE POLICY "Admins and HR can manage execution tracking" ON meeting_execution
FOR ALL USING (TRUE);
