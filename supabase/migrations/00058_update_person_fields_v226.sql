-- Add age to family_member
ALTER TABLE family_member ADD COLUMN IF NOT EXISTS age integer;

-- Ensure vocational_qualification table exists (it was in the list, but let's make sure it's correct)
-- Already exists based on my check earlier. Let's check columns again.

-- Check vocational_qualification columns
-- id, person_id, id_card, certificate_name, obtain_date, created_at, updated_at
-- This matches the requirement.

-- Add missing columns to person table if any
-- Actually, all seem to be there.

-- Standardize names if needed
-- The requirement uses specific labels. I'll update the UI labels.
