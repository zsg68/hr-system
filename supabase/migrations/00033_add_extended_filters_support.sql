-- Add latest_contract_end_date to person table
ALTER TABLE person ADD COLUMN IF NOT EXISTS latest_contract_end_date DATE;

-- Create function to update latest_contract_end_date
CREATE OR REPLACE FUNCTION update_person_latest_contract()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'DELETE') THEN
    UPDATE person
    SET latest_contract_end_date = (
      SELECT end_date 
      FROM contract 
      WHERE person_id = OLD.person_id 
      ORDER BY end_date DESC 
      LIMIT 1
    )
    WHERE id = OLD.person_id;
    RETURN OLD;
  ELSE
    UPDATE person
    SET latest_contract_end_date = (
      SELECT end_date 
      FROM contract 
      WHERE person_id = NEW.person_id 
      ORDER BY end_date DESC 
      LIMIT 1
    )
    WHERE id = NEW.person_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on contract table
DROP TRIGGER IF EXISTS tr_update_person_latest_contract ON contract;
CREATE TRIGGER tr_update_person_latest_contract
AFTER INSERT OR UPDATE OR DELETE ON contract
FOR EACH ROW EXECUTE FUNCTION update_person_latest_contract();

-- Initialize existing data
UPDATE person p
SET latest_contract_end_date = (
  SELECT end_date 
  FROM contract c 
  WHERE c.person_id = p.id 
  ORDER BY end_date DESC 
  LIMIT 1
);