alter table personnel_change 
drop constraint if exists personnel_change_change_type_check;

alter table personnel_change 
add constraint personnel_change_change_type_check 
check (change_type = any (array['入职'::text, '离职'::text, '内部调动'::text, '晋升'::text, '降职'::text, '转正'::text, '试用期延长'::text, '借调'::text, '返岗'::text, '兼职'::text]));
