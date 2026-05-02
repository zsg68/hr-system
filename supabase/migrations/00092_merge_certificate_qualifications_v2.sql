-- Create unified certificate_qualification table
CREATE TABLE IF NOT EXISTS public.certificate_qualification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id UUID NOT NULL REFERENCES public.person(id) ON DELETE CASCADE,
    id_card TEXT NOT NULL,
    category TEXT NOT NULL, -- '职称证书', '注册/执业资格', '职业资格'
    level TEXT, -- Stores title_level
    name TEXT NOT NULL, -- Stores title_name or certificate_name
    major TEXT,
    obtain_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.certificate_qualification ENABLE ROW LEVEL SECURITY;

-- Migration: Professional Title
INSERT INTO public.certificate_qualification (id, person_id, id_card, category, level, name, major, obtain_date, created_at, updated_at)
SELECT id, person_id, id_card, '职称证书', title_level, title_name, major, obtain_date, created_at, updated_at
FROM public.professional_title;

-- Migration: Registration Qualification
INSERT INTO public.certificate_qualification (id, person_id, id_card, category, name, major, obtain_date, created_at, updated_at)
SELECT id, person_id, id_card, '注册/执业资格', certificate_name, major, obtain_date, created_at, updated_at
FROM public.registration_qualification;

-- Migration: Vocational Qualification
INSERT INTO public.certificate_qualification (id, person_id, id_card, category, name, obtain_date, created_at, updated_at)
SELECT id, person_id, id_card, '职业资格', certificate_name, obtain_date, created_at, updated_at
FROM public.vocational_qualification;

-- Add policies
CREATE POLICY "Enable read access for all users" ON public.certificate_qualification FOR SELECT USING (true);
CREATE POLICY "Enable insert for authenticated users only" ON public.certificate_qualification FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for authenticated users only" ON public.certificate_qualification FOR UPDATE USING (true);
CREATE POLICY "Enable delete for authenticated users only" ON public.certificate_qualification FOR DELETE USING (true);
