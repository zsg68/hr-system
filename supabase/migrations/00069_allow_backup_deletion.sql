-- Allow admins to delete backup records
DROP POLICY IF EXISTS "管理员可以删除备份记录" ON public.backup_record;
CREATE POLICY "管理员可以删除备份记录" ON public.backup_record
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);

-- Ensure admins can also delete objects in the backups bucket
DROP POLICY IF EXISTS "Admins can delete backups" ON storage.objects;
CREATE POLICY "Admins can delete backups" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'backups' AND 
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role::text IN ('system_admin', 'group_hr_admin')
  )
);
