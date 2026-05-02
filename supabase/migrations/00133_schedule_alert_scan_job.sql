DO $$
BEGIN
    PERFORM cron.schedule(
        'system-alert-scan-job', 
        '0 1 * * *',           
        'SELECT generate_system_alerts()'
    );
EXCEPTION WHEN OTHERS THEN
    -- 如果任务已存在或其他错误，忽略
END $$;
