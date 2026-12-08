# EduTask hardening plan (December 2026)
Backup taken before any change: schema `backup_20261206_pre_hardening` (copies of all 13 tables, policies, function definitions, grants, triggers, bucket settings, storage metadata, minimal auth user list). Row counts verified against live tables. Not reachable by anon or authenticated. Delete it when no longer needed (it holds personal data). It does not contain uploaded file contents.

Order (one fix at a time, each applied only after approval and tested before the next):
1. DONE (applied and tested): Course registration + course catalogue limited to own department and level. 10 test registrations of the admin account were removed with permission (copy kept in the backup schema).
2. DONE (applied and tested): Notifications: no forged or staff-inserted rows; students can only change `read`
3. DONE (applied and tested): Submission file paths must be the student's own; storage upload also requires a published open assignment and the exact folder layout. Student page now removes repeated dots from file names.
4. DONE (applied and tested): Profile columns locked (role, registration lock, matric number, email, department, level); admin_set_role, admin_set_matric, admin_unlock_registration; admin Users tab updated. Email: the login email is managed by Supabase Auth (no database email-edit function); the profile copy can no longer be edited by anyone.
5. DONE (applied and tested; see report): Lecturers limited to their own courses for lectures, lecture files, attendance and the lecture-files bucket
6. DONE (applied and tested; see report): Remove unneeded table privileges (TRUNCATE, TRIGGER, REFERENCES, anon writes, view writes) and default grants
7. DONE (applied and tested; see report): Staff-table policies apply to signed-in users only; close anonymous access to helper functions
8. DONE (applied and tested; see report): Fix search_path on all definer functions
9. DONE (applied and tested; see report): Upload limits for lecture-files and avatars
10. DONE (applied and tested; see report): Student verification: roster of valid matric numbers, department and level taken from the roster, not from sign-up
Dashboard (cannot be done from here): email confirmation, leaked-password protection.

Dashboard-only (cannot be done from code): turn on email confirmation; turn on leaked-password protection (Pro plan).
Supersedes supabase/proposed/009_security_hardening_PROPOSED.sql, which is kept for reference only and must not be run.
