-- Applied to project xcfgxsfsbcgumlkezyhw.
-- Only administrators can change department_id or level: enforced by a trigger AND by column permissions.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if new.role<>old.role then raise exception 'only an administrator can change a role'; end if;
  if new.department_id is distinct from old.department_id or new.level is distinct from old.level then
    raise exception 'only an administrator can change department or level';
  end if;
  if new.courses_locked<>old.courses_locked then
    if old.courses_locked or not exists(select 1 from student_courses where student_id=new.id) then
      raise exception 'only an administrator can change the registration lock';
    end if;
  end if;
  return new;
end $function$;
revoke update on public.profiles from anon, authenticated;
grant update (full_name, email, matric_no, role, avatar_path, courses_locked, notify_assignments) on public.profiles to authenticated;
create or replace function public.admin_set_placement(target uuid, new_department uuid, new_level int) returns void
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not is_admin() then raise exception 'only an administrator can change department or level'; end if;
  if new_level not in (100,200,300,400) then raise exception 'invalid level'; end if;
  update profiles set department_id = new_department, level = new_level where id = target;
end $function$;
revoke all on function public.admin_set_placement(uuid, uuid, int) from public, anon;
grant execute on function public.admin_set_placement(uuid, uuid, int) to authenticated;
