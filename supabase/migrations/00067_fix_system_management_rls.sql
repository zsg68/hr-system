-- Fix export_template RLS
DROP POLICY IF EXISTS "Admins can manage templates" ON public.export_template;
CREATE POLICY "Admins can manage templates" ON public.export_template
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

-- Fix backup_record RLS
DROP POLICY IF EXISTS "管理员可以查看所有备份记录" ON public.backup_record;
CREATE POLICY "管理员可以查看所有备份记录" ON public.backup_record
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

DROP POLICY IF EXISTS "管理员可以插入备份记录" ON public.backup_record;
CREATE POLICY "管理员可以插入备份记录" ON public.backup_record
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

-- Fix storage RLS for backups bucket
-- We use a more direct check for storage.objects
DROP POLICY IF EXISTS "Service Role Can Access Backups" ON storage.objects;
CREATE POLICY "Admins can access backups bucket" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'backups' AND 
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);
