-- Allow authenticated users to upload files to the 'meeting-files' bucket
CREATE POLICY "Allow authenticated users to upload meeting files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'meeting-files');

-- Allow authenticated users to update their own files in the 'meeting-files' bucket
CREATE POLICY "Allow authenticated users to update meeting files"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'meeting-files');

-- Allow authenticated users to delete files in the 'meeting-files' bucket
CREATE POLICY "Allow authenticated users to delete meeting files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'meeting-files');

-- Allow public access to read files in the 'meeting-files' bucket (since it's a public bucket)
-- Or restricted to authenticated
CREATE POLICY "Allow authenticated users to read meeting files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'meeting-files');
