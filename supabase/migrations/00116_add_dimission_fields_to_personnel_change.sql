ALTER TABLE personnel_change
ADD COLUMN onboarding_date DATE,
ADD COLUMN in_probation BOOLEAN,
ADD COLUMN handover_recipient TEXT,
ADD COLUMN handover_date DATE,
ADD COLUMN handover_content TEXT;
