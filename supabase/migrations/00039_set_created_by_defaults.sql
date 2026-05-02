ALTER TABLE personnel_change ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE person ALTER COLUMN created_by SET DEFAULT auth.uid();
