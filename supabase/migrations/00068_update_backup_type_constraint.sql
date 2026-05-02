ALTER TABLE public.backup_record DROP CONSTRAINT IF EXISTS backup_record_backup_type_check;
ALTER TABLE public.backup_record ADD CONSTRAINT backup_record_backup_type_check CHECK (backup_type = ANY (ARRAY['自动备份'::text, '手动备份'::text, '全员名册汇总'::text]));
