ALTER TABLE filter_views ADD COLUMN sort_order INTEGER DEFAULT 0;

-- Optional: Initialize sort_order with a sequence to preserve existing order
UPDATE filter_views SET sort_order = EXTRACT(EPOCH FROM created_at)::INTEGER;