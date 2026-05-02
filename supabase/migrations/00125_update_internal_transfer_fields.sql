alter table personnel_change 
add column current_job_type text,
add column salary_level text,
add column household_registration_type text,
add column original_contract_term text,
add column family_members jsonb;

comment on column personnel_change.current_job_type is '现任工种';
comment on column personnel_change.salary_level is '工资等级';
comment on column personnel_change.household_registration_type is '户粮关系';
comment on column personnel_change.original_contract_term is '原合同期限';
comment on column personnel_change.family_members is '家庭主要成员情况';
