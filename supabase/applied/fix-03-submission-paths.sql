-- FIX 3 (APPLIED December 2026 as migration "fix_03_submission_file_paths")
create or replace function public.submissions_check_paths() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.file_paths is not null and exists (
    select 1 from unnest(new.file_paths) p
    where p not like new.student_id::text || '/' || new.assignment_id::text || '/%' or position('..' in p) > 0
  ) then
    raise exception 'Submitted files must be uploaded through the assignment form';
  end if;
  return new;
end $$;
create trigger submissions_check_paths_t before insert or update on public.submissions
  for each row execute function public.submissions_check_paths();
revoke execute on function public.submissions_check_paths() from public, anon, authenticated;

alter policy subfile_own_insert on storage.objects with check (
  bucket_id = 'submissions'
  and (storage.foldername(name))[1] = auth.uid()::text
  and array_length(storage.foldername(name), 1) = 2
  and exists (select 1 from assignments a where a.id::text = (storage.foldername(objects.name))[2] and a.status = 'published' and a.deadline > now() and is_registered(a.course_id)));
