-- FIX 10 (APPLIED December 2026, migration "fix_10_student_roster_verification")
-- Approved student list. When app_settings.require_roster is true, only unclaimed matric numbers on the list can register, and department and level come from the list.
create table public.student_roster (matric_no text primary key check (matric_no = upper(btrim(matric_no)) and length(matric_no) between 4 and 40), full_name text,
  department_id uuid not null references public.departments(id), level int not null check (level in (100,200,300,400)), claimed_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now());
alter table public.student_roster enable row level security;
create policy roster_admin on public.student_roster for all to authenticated using (is_admin()) with check (is_admin());
revoke all on public.student_roster from anon;
create table public.app_settings (id boolean primary key default true check (id), require_roster boolean not null default false);
insert into public.app_settings default values;
alter table public.app_settings enable row level security;
create policy settings_admin_read on public.app_settings for select to authenticated using (is_admin());
revoke all on public.app_settings from anon; revoke insert, update, delete on public.app_settings from authenticated;
-- Functions: roster_required(), matric_available(m) (callable signed out, used by the sign-up page); admin_set_roster_required(flag), admin_import_roster(rows jsonb) (admin only);
-- and handle_new_user() now enforces the list. Full function bodies are in the Supabase migration history under the name above.
