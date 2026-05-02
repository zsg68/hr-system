alter table person add column deleted_at timestamp with time zone;

-- 创建索引以加快查询
create index idx_person_deleted_at on person (deleted_at);
