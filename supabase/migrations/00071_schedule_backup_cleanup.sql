-- Schedule the cleanup edge function to run daily at 02:00
-- Note: We use the service key for authentication
SELECT
  cron.schedule(
    'cleanup-old-backups-task',
    '0 2 * * *',
    $$
    SELECT
      net.http_post(
        url := 'https://backend.appmiaoda.com/projects/supabaselite-app-az4v2v98v9xd/functions/v1/cleanup-old-backups',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhdWQiOiJhdXRoZW50aWNhdGVkIiwiaXNzIjoic3VwYWJhc2UiLCJzdWIiOiJzZXJ2aWNlX3JvbGUiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiZXhwIjoyMDgyNDYxMjk1fQ.csKA5DhwG32wralQXLAQeNjP9zIXwseUcMXywfnsGOM'
        ),
        body := '{}'::jsonb
      )
    $$
  );
