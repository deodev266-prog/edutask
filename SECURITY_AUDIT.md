# EduTask database security audit (December 2026)
Scope: Supabase project xcfgxsfsbcgumlkezyhw. Read-only review plus rolled-back tests with temporary accounts. Nothing was changed.

## Answers to the audit questions
1. **Helper functions** `is_admin()`, `is_staff()`, `is_registered(uuid)`: SECURITY DEFINER, owner postgres, `search_path=public`. They take no user-supplied identity: they test `auth.uid()` against `profiles`.
2. **Exposure to signed-out callers**: they are executable by anon/PUBLIC but only describe the caller. Tested as anon: all return false, and anon reads 0 rows of profiles and courses. They cannot be used to probe other users or to escalate. Anon can read only the department list (needed for sign-up).
3. **How admin is decided**: `auth.uid()` (the signature-verified JWT subject) and the `profiles.role` column. Not user metadata and not a client-supplied claim. Sign-up metadata containing `role: admin` was tested and ignored (the account became a student).
4. **RLS**: enabled on all 13 tables. Both views are `security_invoker`, so they obey RLS. No role has BYPASSRLS.
5. **Self-promotion**: blocked (tested): role change, department/level change, registration unlock and profile insert all fail for a student.
6. **Functions**: every SECURITY DEFINER function has a fixed search_path. Trigger functions are not callable by API users. `admin_set_placement` and `register_courses` are callable only when signed in.

Being required by a policy does not make a function safe. These three are safe because they only read the caller's own identity. They are exposed to anon only because several policies apply to the `public` role.

## Findings (confirmed by test unless marked)
| # | Severity | Finding | Fix (in 009 proposal) |
|---|---|---|---|
| 1 | Medium | `register_courses` does not check department, level or role. A student can register for any course and then sees its published assignments (tested). | Item 1 |
| 2 | Medium | Any lecturer can manage every course's lectures, lecture files, attendance and the lecture-files bucket (policies use `is_staff()` only; from policy text, not exploit-tested; UI does not use these yet). | Item 5, needs design decision |
| 3 | Medium | A lecturer can insert notifications for any student with any text (tested). | Item 2 |
| 4 | Medium | A student can set a submission's `file_paths` to another student's path or any storage path (tested). They cannot read those files, but a lecturer is shown them as that student's work. | Item 3 |
| 5 | Medium | Students can edit their own `matric_no` and `email` directly (tested). | Item 4 |
| 6 | Medium (design) | Sign-up trusts self-declared matric number, department and level, and email confirmation is off. Anyone can claim a matric number or choose a level. | Turn on email confirmation; verify matric numbers (allow-list or admin approval). Auth settings, not SQL |
| 7 | Low | `role` and `courses_locked` updates are blocked only by one trigger (rewritten several times). Removing the column rights makes a future trigger mistake harmless. | Item 4 |
| 8 | Low | anon and authenticated hold TRUNCATE, TRIGGER and REFERENCES on every table, anon holds INSERT/UPDATE/DELETE, and authenticated can write to the two views. RLS does not govern TRUNCATE. Not reachable through the API, but reachable through any SQL-execution path. | Item 6 |
| 9 | Low | New tables and functions automatically grant access to anon and authenticated. | Item 6 |
| 10 | Low | Students can edit their own notification text (tested). | Item 2 |
| 11 | Low | Signed-out callers can run the three helper functions (harmless, see above). | Item 7 |
| 12 | Low | search_path is `public` without `pg_temp` last. Needs direct SQL to exploit. | Item 8 |
| 13 | Low | lecture-files and avatars buckets have no size or type limits. | Item 9 |
| 14 | Low | Auth settings: leaked-password protection off, email confirmation off. Dashboard settings. | Dashboard |

## Verified safe
Assignment and submission files: a student sees only files of published assignments in registered courses, never drafts, and an unregistered student sees none. Students cannot read other students' submissions, grades or profiles. An unassigned lecturer sees no submissions or other profiles, and cannot create assignments in a course they do not teach. Direct changes to `publish_at` are blocked by a constraint. Anonymous callers cannot register courses.

## Not tested
Real browser/API requests (tests ran as database roles with JWT claims), the Auth dashboard settings, lectures/attendance behaviour (policy review only).

## Status after hardening (December 2026)
All database fixes from the audit were applied one at a time and tested: registration scope (1), notifications (2), submission file paths (3), profile identity lock and admin functions (4), lecturer course scope (5), table privileges (6), signed-in-only policies and helper functions (7), search_path (8), bucket limits (9), student verification list (10). SQL is in supabase/applied/.
Still open: email confirmation and leaked-password protection (Supabase dashboard); verification list is switched OFF until an admin imports the list and turns it on (Admin > Student list).
Known design trade-offs: the sign-up page can ask whether a matric number is available (needed for friendly errors; it reveals only a yes/no); the 16 signed-in-callable functions flagged by Supabase's linter are intended and each checks the caller itself.
