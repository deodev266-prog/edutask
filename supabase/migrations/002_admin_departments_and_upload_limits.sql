-- Applied to project xcfgxsfsbcgumlkezyhw. The core schema (profiles, courses, student_courses,
-- assignments, submissions, grades, lectures, notifications, attendance) already existed there.
create policy dept_admin on public.departments for all to authenticated using (public.is_admin()) with check (public.is_admin());
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
where id = 'submissions';
