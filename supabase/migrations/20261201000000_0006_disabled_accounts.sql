-- PRD §13 US11: disabling must also stop a session that is already open. The Auth ban only refuses
-- the next login and refresh, so an issued access token stays valid for up to an hour without this.
-- Restrictive policies are ANDed with the owner policies from 0001.
create function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_users where id = (select auth.uid()) and is_active
  );
$$;

revoke execute on function public.is_active_user() from public, anon;
grant execute on function public.is_active_user() to authenticated;

create policy profiles_active on public.profiles as restrictive for all to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));
create policy readings_active on public.readings as restrictive for all to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));
create policy reminders_active on public.reminders as restrictive for all to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));
create policy push_subscriptions_active on public.push_subscriptions as restrictive for all to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));
create policy ai_insights_active on public.ai_insights as restrictive for all to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));
-- Update only: the account must still read its own row to learn it is disabled.
create policy app_users_active on public.app_users as restrictive for update to authenticated
  using ((select public.is_active_user()));
