-- Drop old policies
DROP POLICY IF EXISTS "Authenticated Upload Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Update Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Delete Access" ON storage.objects;

-- Re-create policies with public role to ensure access
CREATE POLICY "Public Upload Access" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'org-dept-attachments');
CREATE POLICY "Public Update Access" ON storage.objects FOR UPDATE TO public WITH CHECK (bucket_id = 'org-dept-attachments');
CREATE POLICY "Public Delete Access" ON storage.objects FOR DELETE TO public USING (bucket_id = 'org-dept-attachments');
