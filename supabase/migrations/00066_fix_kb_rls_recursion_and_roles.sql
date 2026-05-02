-- 1. Redefine helper functions with correct role values (English) and SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_kb_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role::text IN ('system_admin', 'group_hr_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_user_company_v2()
RETURNS text AS $$
BEGIN
  RETURN (SELECT company_name FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Define a robust permission checker for documents to break recursion
CREATE OR REPLACE FUNCTION public.check_kb_document_access(doc_id UUID, doc_company text, doc_status text, doc_created_by UUID)
RETURNS boolean AS $$
DECLARE
  curr_user_id uuid := auth.uid();
  user_role_val text;
  user_company_val text;
BEGIN
  -- Admin bypass
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = curr_user_id AND role::text IN ('system_admin', 'group_hr_admin')) THEN
    RETURN TRUE;
  END IF;

  -- Get current user profile info
  SELECT role::text, company_name INTO user_role_val, user_company_val FROM public.profiles WHERE id = curr_user_id;

  -- Company check (must match, or if user company is null, they might be restricted unless admin)
  IF doc_company IS DISTINCT FROM user_company_val THEN
    RETURN FALSE;
  END IF;

  -- Published, Creator, or Explicit Permission
  IF doc_status = '已发布' OR doc_created_by = curr_user_id THEN
    RETURN TRUE;
  END IF;

  -- Check explicit permissions in kb_permission table
  -- Note: This bypasses RLS on kb_permission because the function is SECURITY DEFINER
  RETURN EXISTS (
    SELECT 1 FROM public.kb_permission 
    WHERE document_id = doc_id 
    AND (role_or_user_id = user_role_val OR role_or_user_id = curr_user_id::text)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Define permission checker for managing permissions
CREATE OR REPLACE FUNCTION public.can_manage_kb_document(doc_id UUID)
RETURNS boolean AS $$
DECLARE
  curr_user_id uuid := auth.uid();
BEGIN
  -- Admin or Creator
  RETURN EXISTS (
    SELECT 1 FROM public.profiles WHERE id = curr_user_id AND role::text IN ('system_admin', 'group_hr_admin')
  ) OR EXISTS (
    SELECT 1 FROM public.kb_document WHERE id = doc_id AND created_by = curr_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Re-apply policies for kb_category
DROP POLICY IF EXISTS "Category access based on company" ON kb_category;
CREATE POLICY "kb_category_access_policy" ON kb_category
  FOR ALL TO authenticated
  USING (
    public.is_kb_admin() OR 
    company_name IS NOT DISTINCT FROM public.get_user_company_v2()
  )
  WITH CHECK (
    public.is_kb_admin() OR 
    company_name IS NOT DISTINCT FROM public.get_user_company_v2()
  );

-- 5. Re-apply policies for kb_document
DROP POLICY IF EXISTS "Document access based on company and permissions" ON kb_document;
CREATE POLICY "kb_document_access_policy" ON kb_document
  FOR ALL TO authenticated
  USING (public.check_kb_document_access(id, company_name, status, created_by))
  WITH CHECK (public.check_kb_document_access(id, company_name, status, created_by));

-- 6. Re-apply policies for kb_permission
DROP POLICY IF EXISTS "Permission management" ON kb_permission;
CREATE POLICY "kb_permission_access_policy" ON kb_permission
  FOR ALL TO authenticated
  USING (public.can_manage_kb_document(document_id))
  WITH CHECK (public.can_manage_kb_document(document_id));

-- 7. Re-apply policies for kb_attachment
DROP POLICY IF EXISTS "Attachment access based on document access" ON kb_attachment;
CREATE POLICY "kb_attachment_access_policy" ON kb_attachment
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.kb_document WHERE id = document_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.kb_document WHERE id = document_id));

-- 8. Re-apply policies for kb_document_version
DROP POLICY IF EXISTS "Version access based on document access" ON kb_document_version;
CREATE POLICY "kb_version_access_policy" ON kb_document_version
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.kb_document WHERE id = document_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.kb_document WHERE id = document_id));
