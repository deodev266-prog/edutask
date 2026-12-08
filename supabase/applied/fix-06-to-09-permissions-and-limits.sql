-- FIX 6 (migrations "fix_06_remove_unneeded_privileges", "fix_06b_remove_maintain_privilege")
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;
revoke insert, update, delete on public.assignment_overview, public.assignment_submission_status from authenticated;
revoke insert, delete on public.profiles from authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
alter default privileges in schema public revoke insert, update, delete on tables from anon;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;   -- NEW FUNCTIONS NEED AN EXPLICIT GRANT
revoke maintain on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke maintain on tables from anon, authenticated;
-- FIX 7 ("fix_07_signed_in_only_policies_and_helpers")
alter policy course_staff on public.courses to authenticated; alter policy nt_read on public.notifications to authenticated; alter policy nt_update on public.notifications to authenticated;
alter policy prof_update on public.profiles to authenticated; alter policy sc_admin on public.student_courses to authenticated; alter policy sub_insert on public.submissions to authenticated;
revoke execute on function public.is_admin(), public.is_staff(), public.is_registered(uuid) from public, anon;
grant execute on function public.is_admin(), public.is_staff(), public.is_registered(uuid) to authenticated;
-- FIX 8 ("fix_08_function_search_path")
do $$ declare f record; begin for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace loop execute format('alter function %s set search_path = public, pg_temp', f.sig); end loop; end $$;
-- FIX 9 ("fix_09_bucket_upload_limits")
update storage.buckets set file_size_limit = 26214400, allowed_mime_types = array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png','image/webp','text/plain'] where id = 'lecture-files';
update storage.buckets set file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'avatars';
