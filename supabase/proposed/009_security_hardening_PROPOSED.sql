-- PROPOSED hardening from the December 2026 audit. NOT APPLIED and NOT YET TESTED.
-- Do not run directly. Items 4 and 7 need matching app changes (admin Users tab must call admin_set_role).
-- Each item is independent; apply and test them one at a time.

-- 1. Course registration: students only, own department and level, no duplicates.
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

-- 2. Notifications: staff cannot insert them directly (assignment triggers still create them); students may only change "read".
drop policy if exists nt_staff on public.notifications;
revoke update on public.notifications from anon, authenticated;
grant update ("read") on public.notifications to authenticated;

-- 3. Submitted file paths must sit in the student's own folder for that assignment.
create or replace function public.submissions_check_paths() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.file_paths is not null and exists (select 1 from unnest(new.file_paths) p where p not like new.student_id::text || '/' || new.assignment_id::text || '/%') then
    raise exception 'Submitted files must be uploaded through the assignment form';
  end if;
  return new;
end $$;
create trigger submissions_check_paths_t before insert or update on public.submissions for each row execute function public.submissions_check_paths();
revoke execute on function public.submissions_check_paths() from public, anon, authenticated;

-- 4. Profiles: role, registration lock, matric number and email can no longer be changed by direct update.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_path, notify_assignments) on public.profiles to authenticated;
create or replace function public.admin_set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'only an administrator can change a role'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('student', 'lecturer', 'admin') then raise exception 'invalid role'; end if;
  update profiles set role = new_role where id = target;
end $$;
revoke all on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- 5. (Needs a design decision, see SECURITY_AUDIT.md) Scope lectures, lecture_files, attendance and the lecture-files bucket to the lecturer's own courses.

-- 6. Table privileges: remove rights nobody needs (RLS does not govern TRUNCATE).
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;
revoke insert, update, delete on public.assignment_overview, public.assignment_submission_status from authenticated;
revoke insert, delete on public.profiles from authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- 7. Helper functions: make staff-table policies apply to signed-in users only, then close anonymous access.
alter policy att_read on public.attendance to authenticated;       alter policy att_staff on public.attendance to authenticated;
alter policy course_staff on public.courses to authenticated;      alter policy lf_read on public.lecture_files to authenticated;
alter policy lf_staff on public.lecture_files to authenticated;    alter policy lec_read on public.lectures to authenticated;
alter policy lec_staff on public.lectures to authenticated;        alter policy nt_read on public.notifications to authenticated;
alter policy nt_update on public.notifications to authenticated;   alter policy prof_update on public.profiles to authenticated;
alter policy sc_admin on public.student_courses to authenticated;  alter policy sub_insert on public.submissions to authenticated;
revoke execute on function public.is_admin(), public.is_staff(), public.is_registered(uuid) from public, anon;
grant execute on function public.is_admin(), public.is_staff(), public.is_registered(uuid) to authenticated;

-- 8. Definer functions: keep the search path fixed and put the temp schema last.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef loop
    execute format('alter function %s set search_path = public, pg_temp', f.sig);
  end loop; end $$;

-- 9. Upload limits for the two buckets that have none (adjust the numbers to taste).
update storage.buckets set file_size_limit = 20971520 where id = 'lecture-files';
update storage.buckets set file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'] where id = 'avatars';
