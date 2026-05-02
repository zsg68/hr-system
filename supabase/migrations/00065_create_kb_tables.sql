-- Knowledge Base Category
CREATE TABLE IF NOT EXISTS kb_category (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  parent_id UUID REFERENCES kb_category(id) ON DELETE CASCADE,
  sort_order INTEGER DEFAULT 0,
  company_name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Knowledge Base Document
CREATE TABLE IF NOT EXISTS kb_document (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category_id UUID REFERENCES kb_category(id) ON DELETE SET NULL,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('rich-text', 'markdown', 'attachment')),
  content TEXT,
  tags TEXT[],
  keywords TEXT,
  status TEXT NOT NULL DEFAULT '草稿' CHECK (status IN ('草稿', '待审核', '已发布', '已归档')),
  company_name TEXT NOT NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Document Versions
CREATE TABLE IF NOT EXISTS kb_document_version (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES kb_document(id) ON DELETE CASCADE,
  version_number TEXT NOT NULL,
  content TEXT,
  modified_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  modified_at TIMESTAMPTZ DEFAULT now(),
  modified_reason TEXT
);

-- Document Permissions
CREATE TABLE IF NOT EXISTS kb_permission (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES kb_document(id) ON DELETE CASCADE,
  role_or_user_id TEXT NOT NULL,
  permission_type TEXT NOT NULL CHECK (permission_type IN ('查看', '编辑', '删除')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Document Attachments
CREATE TABLE IF NOT EXISTS kb_attachment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES kb_document(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT,
  file_type TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Search History
CREATE TABLE IF NOT EXISTS kb_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  keyword TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE kb_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_document ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_document_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_permission ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_attachment ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_search_history ENABLE ROW LEVEL SECURITY;

-- Helper function for role-based company access
CREATE OR REPLACE FUNCTION get_user_company()
RETURNS TEXT AS $$
  SELECT company_name FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role::TEXT FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- kb_category Policies
CREATE POLICY "Category access based on company" ON kb_category
  FOR ALL TO authenticated
  USING (
    get_user_role() IN ('系统管理员', '集团人事管理员') OR
    company_name = get_user_company()
  );

-- kb_document Policies
CREATE POLICY "Document access based on company and permissions" ON kb_document
  FOR ALL TO authenticated
  USING (
    get_user_role() IN ('系统管理员', '集团人事管理员') OR
    (company_name = get_user_company() AND (
      status = '已发布' OR 
      created_by = auth.uid() OR
      EXISTS (
        SELECT 1 FROM kb_permission 
        WHERE document_id = kb_document.id 
        AND (role_or_user_id = get_user_role() OR role_or_user_id = auth.uid()::TEXT)
      )
    ))
  );

-- kb_document_version Policies
CREATE POLICY "Version access based on document access" ON kb_document_version
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM kb_document WHERE id = document_id)
  );

-- kb_permission Policies
CREATE POLICY "Permission management" ON kb_permission
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM kb_document WHERE id = document_id AND (created_by = auth.uid() OR get_user_role() IN ('系统管理员', '集团人事管理员')))
  );

-- kb_attachment Policies
CREATE POLICY "Attachment access based on document access" ON kb_attachment
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM kb_document WHERE id = document_id)
  );

-- kb_search_history Policies
CREATE POLICY "Search history personal access" ON kb_search_history
  FOR ALL TO authenticated
  USING (user_id = auth.uid());
