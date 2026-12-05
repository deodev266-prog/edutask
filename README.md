# EduTask
Backend: Supabase project xcfgxsfsbcgumlkezyhw (schema already in place; migration 002 applied).
1. Make the first admin in the SQL Editor: update profiles set role='admin' where matric_no='YOUR MATRIC';
2. Serve over https or localhost (python -m http.server), open index.html.
3. Email confirmation is off, so new accounts can log in straight away.

## Opening experience (stage 1)
- Logo: `logoSVG()` in assets/js/config.js (document, pencil, circled check). Animation CSS is in assets/css/style.css (`.et-*`), transparent background, honours reduced-motion.
- Loader: the logo appears automatically on every page whenever the app is waiting on Supabase.
- Splash + 3-screen onboarding live in index.html. Onboarding shows once per device (localStorage key `edutask_onboarded`).

## Authentication (stage 2)
- Same Supabase Auth (email + password). Google sign-in is not enabled in this project, so it is not shown.
- Login, student sign-up, forgot password and reset-password all live in index.html. Passwords are handled by Supabase Auth only.
- Validation: email format, 8+ characters with a letter and a number for new passwords, matching confirmation, friendly error messages.
- Reset emails link back to index.html. In Supabase > Authentication > URL Configuration, set the Site URL and add your deployed address to Redirect URLs, or the link will not return to the app.

## Header, notifications, theme (stages 3-5)
- assets/js/shell.js: one shared header (brand, notification bell for students, account menu with Appearance and Log out). Mounted by each dashboard with `Shell.mount(profile)`.
- Notifications come from the existing `notifications` table (student_id, message, read, created_at). The title is the text before the first colon of the message. Students can mark one or all as read (the existing RLS allows only their own rows). The list refreshes when the bell opens and when the tab regains focus.
- assets/js/theme.js (loaded in <head>): Light / Dark / System, saved under `edutask_theme`. Colours are CSS variables in style.css, with dark values under `[data-bs-theme=dark]`.
- Skeleton placeholders (`skel()` in each page) show while lists load.

## Settings and change password (stages 6-7)
- pages/settings.html (all roles, opened from the account menu): account details, edit full name, Light/Dark/System, assignment-alert switch (students), change password, log out / log out of all devices, support links.
- Matric number, department, level and role are shown but not editable by users.
- Change password: the current password is re-checked with Supabase Auth, then `updateUser` sets the new one. EduTask never stores passwords. New passwords need 8+ characters with a letter and a number.
- Alert preference is `profiles.notify_assignments` (migration 003). The assignment trigger skips students who turned alerts off.
- pages/legal.html holds Help, Privacy and Terms (#help, #privacy, #terms). Privacy and Terms are working drafts: have your institution review them before launch.
- assets/js/forms.js holds the shared form helpers used by the login page and Settings.

## Security hardening (migrations 004, 005)
- Students cannot change `department_id` or `level` (trigger plus column permissions). Admins change them with `select admin_set_placement(student_id, department_id, level)`.
- Students may update only their own profile fields (name, alert preference, etc.); role and registration lock stay admin-only.
- Trigger functions and `register_courses` are no longer callable by anonymous users.
- Required in the Supabase dashboard (cannot be set from code): Authentication > URL Configuration > Site URL = your live address, Redirect URLs include it (add `https://YOUR-DOMAIN/**`). Also consider enabling leaked-password protection (Authentication > Providers > Email, Pro plan).
- PWA icons are generated from the EduTask logo (any + maskable).
