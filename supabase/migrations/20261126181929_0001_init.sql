-- 0001_init: tables, constraints, indexes, triggers (PRD §8, plan 5.2).

create function public.is_valid_timezone(tz text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  perform now() at time zone tz;
  return true;
exception when others then
  return false;
end $$;

create table public.app_users (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 30),
  role text not null default 'user' check (role in ('admin', 'user')),
  timezone text not null default 'Asia/Jakarta' check (public.is_valid_timezone(timezone)),
  must_change_password boolean not null default true,
  is_active boolean not null default true,
  ai_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 100),
  nickname text not null check (char_length(nickname) between 1 and 30),
  sex text check (sex in ('L', 'P')),
  birth_date date check (birth_date between '1900-01-01' and current_date),
  height_cm numeric(4, 1) check (height_cm between 50 and 250),
  weight_kg numeric(4, 1) check (weight_kg between 2 and 300),
  weight_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  measured_at timestamptz not null check (measured_at <= now() + interval '5 minutes'),
  systolic smallint not null check (systolic between 50 and 299),
  diastolic smallint not null check (diastolic between 30 and 200),
  pulse smallint not null check (pulse between 30 and 200),
  period text not null check (period in ('pagi', 'malam', 'lainnya')),
  arm text check (arm in ('kiri', 'kanan')),
  medication_taken boolean,
  cuff_ok boolean,
  irregular_heartbeat boolean not null default false,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint readings_systolic_gt_diastolic check (systolic > diastolic)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_users (id) on delete cascade,
  -- A deleted profile keeps the reminder; the notification then shows only the label.
  profile_id uuid references public.profiles (id) on delete set null,
  label text not null check (char_length(label) between 1 and 40),
  time_local text not null check (time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  days_of_week integer[] not null default '{0,1,2,3,4,5,6}'
    check (days_of_week <@ array[0, 1, 2, 3, 4, 5, 6] and cardinality(days_of_week) > 0),
  enabled boolean not null default true,
  last_sent_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  range_start timestamptz not null,
  range_end timestamptz not null,
  reading_count integer not null,
  model text not null,
  content jsonb not null,
  created_at timestamptz not null default now()
);

-- Failed sign-ins per username for the login throttle (D20). Secret key only.
create table public.login_attempts (
  id bigint generated always as identity primary key,
  username text not null,
  attempted_at timestamptz not null default now()
);

create index readings_profile_id_measured_at_idx on public.readings (profile_id, measured_at desc);
create index profiles_owner_id_idx on public.profiles (owner_id);
create index reminders_owner_id_idx on public.reminders (owner_id);
create index reminders_profile_id_idx on public.reminders (profile_id);
create index push_subscriptions_owner_id_idx on public.push_subscriptions (owner_id);
create index ai_insights_profile_id_created_at_idx on public.ai_insights (profile_id, created_at desc);
create index login_attempts_username_attempted_at_idx on public.login_attempts (username, attempted_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger app_users_set_updated_at before update on public.app_users
  for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger readings_set_updated_at before update on public.readings
  for each row execute function public.set_updated_at();
create trigger reminders_set_updated_at before update on public.reminders
  for each row execute function public.set_updated_at();

-- The server owns weight_updated_at: it moves only when weight_kg changes, whatever the client sends.
create function public.set_weight_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.weight_updated_at := case when new.weight_kg is null then null else now() end;
  elsif new.weight_kg is distinct from old.weight_kg then
    new.weight_updated_at := now();
  else
    new.weight_updated_at := old.weight_updated_at;
  end if;
  return new;
end;
$$;

create trigger profiles_set_weight_updated_at before insert or update on public.profiles
  for each row execute function public.set_weight_updated_at();

create function public.create_default_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.profiles (owner_id, full_name, nickname)
  values (new.id, new.display_name, new.display_name);
  return new;
end;
$$;

create trigger app_users_create_default_profile after insert on public.app_users
  for each row execute function public.create_default_profile();

-- Row Level Security (plan 5.1 access control). Every policy targets authenticated;
-- anon gets no policy, so it sees nothing.

alter table public.app_users enable row level security;
alter table public.profiles enable row level security;
alter table public.readings enable row level security;
alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.ai_insights enable row level security;
alter table public.login_attempts enable row level security;

-- Security definer reads app_users as the table owner, so the app_users policy below does not recurse.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_users
    where id = (select auth.uid()) and role = 'admin' and is_active
  );
$$;

-- Functions are executable by PUBLIC by default; anon inherits that, so revoke both.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy app_users_select on public.app_users for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy app_users_update on public.app_users for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- RLS cannot limit columns: role, is_active, must_change_password and username change only with the secret key (D7).
revoke update on public.app_users from authenticated;
grant update (display_name, timezone, ai_consent_at) on public.app_users to authenticated;

create policy profiles_select on public.profiles for select to authenticated
  using (owner_id = (select auth.uid()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy profiles_delete on public.profiles for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy readings_select on public.readings for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));
create policy readings_insert on public.readings for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));
create policy readings_update on public.readings for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));
create policy readings_delete on public.readings for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));

create policy reminders_select on public.reminders for select to authenticated
  using (owner_id = (select auth.uid()));
create policy reminders_insert on public.reminders for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (profile_id is null
      or exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())))
  );
create policy reminders_update on public.reminders for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (profile_id is null
      or exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())))
  );
create policy reminders_delete on public.reminders for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy push_subscriptions_select on public.push_subscriptions for select to authenticated
  using (owner_id = (select auth.uid()));
create policy push_subscriptions_insert on public.push_subscriptions for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy push_subscriptions_update on public.push_subscriptions for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy push_subscriptions_delete on public.push_subscriptions for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy ai_insights_select on public.ai_insights for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));
-- The AI route saves with the user's session (plan 5.1); no update or delete policy.
create policy ai_insights_insert on public.ai_insights for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = profile_id and p.owner_id = (select auth.uid())));

-- login_attempts: RLS on, no policy. Only the secret key (service_role, bypasses RLS) reads or writes it.
