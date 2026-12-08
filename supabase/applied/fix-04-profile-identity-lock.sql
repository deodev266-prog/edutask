-- FIX 4 (APPLIED December 2026 as migrations "fix_04_lock_profile_identity_columns" and "fix_04b_admin_set_role_enum_cast")
-- Users may change only full_name, avatar_path and notify_assignments. Role, registration lock, matric number, email, department and level change only through admin functions.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_path, notify_assignments) on public.profiles to authenticated;

create or replace function public.admin_set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'only an administrator can change a role'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('student', 'lecturer', 'admin') then raise exception 'invalid role'; end if;
  update profiles set role = new_role::public.user_role where id = target;
  if not found then raise exception 'User not found'; end if;
end $$;

create or replace function public.admin_set_matric(target uuid, new_matric text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare m text := upper(btrim(coalesce(new_matric, '')));
begin
  if not is_admin() then raise exception 'only an administrator can change a matric number'; end if;
  if length(m) < 4 or length(m) > 40 or m !~ '^[A-Z0-9/._-]+$' then raise exception 'Enter a valid matric number (letters, numbers and / . _ - only)'; end if;
  begin
    update profiles set matric_no = m where id = target;
  exception when unique_violation then
    raise exception 'That matric number already belongs to another account';
  end;
  if not found then raise exception 'User not found'; end if;
end $$;

create or replace function public.admin_unlock_registration(target uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'only an administrator can unlock registration'; end if;
  update profiles set courses_locked = false where id = target and role = 'student' and courses_locked;
  if not found then raise exception 'That student is not locked or does not exist'; end if;
end $$;

revoke all on function public.admin_set_role(uuid, text), public.admin_set_matric(uuid, text), public.admin_unlock_registration(uuid) from public, anon;
grant execute on function public.admin_set_role(uuid, text), public.admin_set_matric(uuid, text), public.admin_unlock_registration(uuid) to authenticated;

-- register_courses now keeps existing registrations when a student re-registers after an admin unlock (insert ... on conflict do nothing); rest unchanged from Fix 1.
