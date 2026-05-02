-- Create a bucket for organization and department attachments
INSERT INTO storage.buckets (id, name, public) 
VALUES ('org-dept-attachments', 'org-dept-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public access to read files in the bucket
CREATE POLICY "Public Read Access" ON storage.objects FOR SELECT USING (bucket_id = 'org-dept-attachments');

-- Allow authenticated users to upload files to the bucket
CREATE POLICY "Authenticated Upload Access" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'org-dept-attachments');

-- Allow authenticated users to update files in the bucket
CREATE POLICY "Authenticated Update Access" ON storage.objects FOR UPDATE TO authenticated WITH CHECK (bucket_id = 'org-dept-attachments');

-- Allow authenticated users to delete files in the bucket
CREATE POLICY "Authenticated Delete Access" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'org-dept-attachments');
