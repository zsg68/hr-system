ALTER TABLE person ADD COLUMN IF NOT EXISTS professional_technical_position text;
ALTER TABLE person ADD COLUMN IF NOT EXISTS familiar_expertise text;

-- Add comments for clarity
COMMENT ON COLUMN person.professional_technical_position IS '专业技术职务';
COMMENT ON COLUMN person.familiar_expertise IS '熟悉专业有何专长';
