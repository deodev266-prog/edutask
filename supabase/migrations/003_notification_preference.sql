-- Applied to project xcfgxsfsbcgumlkezyhw.
alter table public.profiles add column if not exists notify_assignments boolean not null default true;
create or replace function public.notify_new_assignment() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into notifications(student_id, message)
  select sc.student_id, 'New assignment in '||c.code||': '||new.title||' (due '||to_char(new.deadline at time zone 'Africa/Lagos','DD Mon YYYY HH24:MI')||')'
  from student_courses sc join courses c on c.id = new.course_id
  join profiles p on p.id = sc.student_id and p.notify_assignments
  where sc.course_id = new.course_id;
  return new;
end $function$;
