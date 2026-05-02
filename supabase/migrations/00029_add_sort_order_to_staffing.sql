-- Add sort order columns to org_dept_position table
ALTER TABLE org_dept_position ADD COLUMN IF NOT EXISTS org_sort_order INTEGER DEFAULT 0;
ALTER TABLE org_dept_position ADD COLUMN IF NOT EXISTS dept_sort_order INTEGER DEFAULT 0;
ALTER TABLE org_dept_position ADD COLUMN IF NOT EXISTS position_sort_order INTEGER DEFAULT 0;

-- Update existing data to have initial sort orders
WITH org_orders AS (
  SELECT org_name, ROW_NUMBER() OVER (ORDER BY org_name) as sort_val
  FROM (SELECT DISTINCT org_name FROM org_dept_position) t
)
UPDATE org_dept_position p
SET org_sort_order = o.sort_val
FROM org_orders o
WHERE p.org_name = o.org_name;

WITH dept_orders AS (
  SELECT org_name, dept_name, ROW_NUMBER() OVER (PARTITION BY org_name ORDER BY dept_name) as sort_val
  FROM (SELECT DISTINCT org_name, dept_name FROM org_dept_position) t
)
UPDATE org_dept_position p
SET dept_sort_order = d.sort_val
FROM dept_orders d
WHERE p.org_name = d.org_name AND p.dept_name = d.dept_name;

WITH pos_orders AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY org_name, dept_name ORDER BY position_name) as sort_val
  FROM org_dept_position
)
UPDATE org_dept_position p
SET position_sort_order = po.sort_val
FROM pos_orders po
WHERE p.id = po.id;
