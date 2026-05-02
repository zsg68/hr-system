ALTER TABLE person DROP COLUMN IF EXISTS party_member_date;
COMMENT ON COLUMN person.party_join_date IS '入党（团）时间';