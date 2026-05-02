insert into storage.buckets (id, name, public) 
values ('backups', 'backups', false);

-- 允许服务角色读写
create policy "Service Role Can Access Backups" on storage.objects
  for all to service_role using (bucket_id = 'backups');
