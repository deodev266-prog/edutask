-- FIX 1 (APPLIED December 2026 as migration "fix_01_course_registration_scope"): registration and the course catalogue are limited to the student's own department and level.

create or replace function public.register_courses(course_ids uuid[]) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare me profiles%rowtype; ids uuid[];
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null or me.role <> 'student' then raise exception 'Only students can register courses'; end if;
  if me.courses_locked then raise exception 'Course registration is already submitted'; end if;
  select array_agg(distinct x) into ids from unnest(course_ids) x;
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'Select at least one course'; end if;
  if exists (select 1 from unnest(ids) x where not exists (select 1 from courses c where c.id = x and c.department_id = me.department_id and c.level = me.level)) then
    raise exception 'You can only register courses for your own department and level';
  end if;
  insert into student_courses (student_id, course_id) select me.id, unnest(ids);
  update profiles set courses_locked = true where id = me.id;
end $$;

drop policy if exists course_read on public.courses;
create policy course_read on public.courses for select to authenticated using (
  is_admin() or teaches_course(id) or is_registered(id)
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'student' and p.department_id = courses.department_id and p.level = courses.level));
