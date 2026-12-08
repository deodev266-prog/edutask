-- FIX 5 (APPLIED December 2026, migration "fix_05_lecturer_course_scope")
drop policy if exists lec_staff on public.lectures; drop policy if exists lec_read on public.lectures;
create policy lec_manage on public.lectures for all to authenticated using (can_manage_course(course_id)) with check (can_manage_course(course_id) and (created_by = auth.uid() or is_admin()));
create policy lec_read on public.lectures for select to authenticated using (can_manage_course(course_id) or is_registered(course_id));
drop policy if exists lf_staff on public.lecture_files; drop policy if exists lf_read on public.lecture_files;
create policy lf_manage on public.lecture_files for all to authenticated
  using (exists (select 1 from lectures l where l.id = lecture_files.lecture_id and can_manage_course(l.course_id)))
  with check (exists (select 1 from lectures l where l.id = lecture_files.lecture_id and can_manage_course(l.course_id)));
create policy lf_read on public.lecture_files for select to authenticated
  using (exists (select 1 from lectures l where l.id = lecture_files.lecture_id and (can_manage_course(l.course_id) or is_registered(l.course_id))));
drop policy if exists att_staff on public.attendance; drop policy if exists att_read on public.attendance;
create policy att_manage on public.attendance for all to authenticated using (can_manage_course(course_id)) with check (can_manage_course(course_id));
create policy att_read on public.attendance for select to authenticated using (student_id = auth.uid() or can_manage_course(course_id));
-- Lecture files are stored at <lecture id>/<file name>.
drop policy if exists lecfile_staff on storage.objects;
create policy lecfile_manage on storage.objects for all to authenticated
  using (bucket_id = 'lecture-files' and exists (select 1 from lectures l where l.id::text = (storage.foldername(name))[1] and can_manage_course(l.course_id)))
  with check (bucket_id = 'lecture-files' and array_length(storage.foldername(name), 1) = 1 and exists (select 1 from lectures l where l.id::text = (storage.foldername(name))[1] and can_manage_course(l.course_id)));
