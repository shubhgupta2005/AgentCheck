-- Accounts: email + password via Supabase Auth.
-- Run once in Supabase → SQL Editor. Also turn OFF "Confirm email"
-- (Authentication → Sign In / Providers → Email) so sign-up logs users straight in.

-- A profile row for every new user (profiles table is from 0001).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Saved / hidden jobs per user. No foreign key to jobs: closed jobs get pruned,
-- but a user's saved list should survive that.
create table if not exists job_prefs (
  user_id    uuid not null references auth.users (id) on delete cascade,
  job_id     text not null,
  kind       text not null check (kind in ('saved', 'hidden')),
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

alter table job_prefs enable row level security;

drop policy if exists "own job prefs" on job_prefs;
create policy "own job prefs" on job_prefs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
