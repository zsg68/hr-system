-- Drop old restrictive policies
DROP POLICY IF EXISTS "Allow authenticated users to upload meeting files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update meeting files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete meeting files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read meeting files" ON storage.objects;

-- Create broad policies for meeting-files bucket
CREATE POLICY "Public Manage Meeting Files"
ON storage.objects FOR ALL
TO public
USING (bucket_id = 'meeting-files')
WITH CHECK (bucket_id = 'meeting-files');
