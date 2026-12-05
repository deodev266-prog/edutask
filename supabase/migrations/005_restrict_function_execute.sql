-- Applied to project xcfgxsfsbcgumlkezyhw.
revoke execute on function public.enforce_deadline(), public.guard_profile(), public.handle_new_user(), public.notify_new_assignment() from public, anon, authenticated;
revoke execute on function public.register_courses(uuid[]) from public, anon;
grant execute on function public.register_courses(uuid[]) to authenticated;
