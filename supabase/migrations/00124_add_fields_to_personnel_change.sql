alter table personnel_change 
add column mobile text,
add column salary_package text,
add column home_address text,
add column recruitment_reason text;

comment on column personnel_change.mobile is '电话号码';
comment on column personnel_change.salary_package is '薪酬待遇';
comment on column personnel_change.home_address is '家庭住址';
comment on column personnel_change.recruitment_reason is '招聘理由';
