-- Create import_history table
CREATE TABLE IF NOT EXISTS public.import_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    importer_id UUID REFERENCES public.profiles(id),
    import_type TEXT NOT NULL,
    file_name TEXT,
    success_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    status TEXT DEFAULT '已完成', -- '已完成', '已撤销'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add import_batch_id and previous_person_data to personnel_change
ALTER TABLE public.personnel_change ADD COLUMN IF NOT EXISTS import_batch_id UUID REFERENCES public.import_history(id);
ALTER TABLE public.personnel_change ADD COLUMN IF NOT EXISTS previous_person_data JSONB;
ALTER TABLE public.personnel_change ADD COLUMN IF NOT EXISTS synced_record_ids JSONB; -- To track created work_experience/position_change IDs

-- Enable RLS for import_history
ALTER TABLE public.import_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to select import_history" 
ON public.import_history FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert import_history" 
ON public.import_history FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update import_history" 
ON public.import_history FOR UPDATE TO authenticated USING (true);

-- Function to help with revert if needed (optional, logic will be in Edge Function)
