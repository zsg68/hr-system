-- Add daily system backup cron job
SELECT cron.schedule(
    'daily-system-backup-job',
    '0 0 * * *',
    $$
    SELECT
      net.http_post(
        url := 'https://backend.appmiaoda.com/projects/supabaselite-app-az4v2v98v9xd/functions/v1/generate-roster-backup',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhdWQiOiJhdXRoZW50aWNhdGVkIiwiaXNzIjoic3VwYWJhc2UiLCJzdWIiOiJzZXJ2aWNlX3JvbGUiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiZXhwIjoyMDgyNDYxMjk1fQ.csKA5DhwG32wralQXLAQeNjP9zIXwseUcMXywfnsGOM'
        ),
        body := '{"backup_type": "自动备份", "remarks": "系统每日凌晨自动全量备份"}'::jsonb
      )
    $$
);