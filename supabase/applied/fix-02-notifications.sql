-- FIX 2 (APPLIED December 2026 as migration "fix_02_notifications_lockdown")
drop policy if exists nt_staff on public.notifications;
revoke update on public.notifications from anon, authenticated;
grant update ("read") on public.notifications to authenticated;
