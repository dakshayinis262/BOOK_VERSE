-- Migration: Fix `permission denied for table profiles` (42501) and eliminate RLS recursion
-- Safe to run in Supabase SQL Editor (idempotent).

-- 1. Ensure schema & table privileges are granted to Supabase roles (RLS still enforces row-level access)
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;

-- 2. Ensure RLS is enabled (never disable RLS)
alter table public.profiles enable row level security;

-- 3. Non-recursive SECURITY DEFINER helpers so policies on `profiles` never self-recurse
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.get_my_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.get_my_profile_role() from public;
grant execute on function public.get_my_profile_role() to authenticated;

-- 4. Drop old/recursive policies if present
drop policy if exists "Users can view own profile or admins view all" on public.profiles;
drop policy if exists "Users can update own non-role fields" on public.profiles;
drop policy if exists "Users can insert own student profile" on public.profiles;
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_insert_own_student" on public.profiles;
drop policy if exists "profiles_update_own_non_role" on public.profiles;

-- 5. Recreate secure, non-recursive RLS policies
-- SELECT: Authenticated users can read only their own profile; admins can read all profiles
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or public.is_admin()
  );

-- INSERT: Authenticated users can only insert a profile for their own auth.uid() with role = 'student'
create policy "profiles_insert_own_student"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and role = 'student'
  );

-- UPDATE: Authenticated users can update only their own profile and cannot escalate their role
create policy "profiles_update_own_non_role"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.get_my_profile_role()
  );

-- 6. Ensure signup trigger securely creates a 'student' profile for new auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', 'Student'),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Backfill profiles for any existing auth.users that were created before the trigger existed
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', 'Student'),
  'student'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 8. Also ensure books table grants SELECT to anon & authenticated (protected by RLS)
grant select on table public.books to anon, authenticated;
grant insert, update, delete on table public.books to authenticated;
