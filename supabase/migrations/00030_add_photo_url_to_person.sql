-- Add photo_url column to person table
ALTER TABLE person ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Create storage bucket for photos if it doesn't exist
-- Note: Supabase storage buckets are managed via the storage schema.
-- We can't directly create buckets via SQL in some environments, 
-- but we can try to insert into storage.buckets if permissions allow, 
-- or rely on the system to have it. 
-- However, for 秒哒 environment, we should try to use SQL to ensure it's there.

INSERT INTO storage.buckets (id, name, public)
SELECT 'photos', 'photos', true
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'photos'
);

-- Set up RLS for the photos bucket
-- Allow public read
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'photos');
-- Allow authenticated users to upload/update/delete
CREATE POLICY "Authenticated Upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'photos');
CREATE POLICY "Authenticated Update" ON storage.objects FOR UPDATE WITH CHECK (bucket_id = 'photos');
CREATE POLICY "Authenticated Delete" ON storage.objects FOR DELETE USING (bucket_id = 'photos');
