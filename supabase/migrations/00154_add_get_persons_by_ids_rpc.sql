CREATE OR REPLACE FUNCTION get_persons_by_ids(p_ids UUID[])
RETURNS SETOF person AS $$
BEGIN
    RETURN QUERY SELECT * FROM person WHERE id = ANY(p_ids);
END;
$$ LANGUAGE plpgsql STABLE;
