-- Migration: Create public.borrowings (if missing) and secure atomic RPCs:
--   public.borrow_book(p_book_id uuid)
--   public.request_return_book(p_borrowing_id uuid)
--   public.renew_borrowing(p_borrowing_id uuid)
--   public.process_book_return(p_borrowing_id uuid)
-- Safe to run in Supabase SQL Editor (idempotent).
-- Supports both boolean `availability` schema and numeric `available_copies` schema.
-- Preserves RLS and never allows anonymous borrowing.

-- 1. Ensure borrowings table exists
create table if not exists public.borrowings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  status text not null default 'active'
    check (status in ('pending', 'active', 'return_requested', 'returned', 'overdue', 'rejected')),
  borrow_date timestamptz not null default now(),
  due_date timestamptz not null default (now() + interval '14 days'),
  return_date timestamptz,
  renewed_count int not null default 0,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select on table public.borrowings to authenticated;

alter table public.borrowings enable row level security;

drop policy if exists "Students view own borrowings, admins view all" on public.borrowings;
create policy "Students view own borrowings, admins view all"
  on public.borrowings
  for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 2. Atomic public.borrow_book(p_book_id uuid)
create or replace function public.borrow_book(p_book_id uuid)
returns public.borrowings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_active_count int;
  v_has_avail_copies boolean;
  v_has_availability boolean;
  v_avail_copies int;
  v_is_available boolean;
  v_book_exists boolean;
  v_record public.borrowings;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Enforce max 5 active/pending borrowings per user
  select count(*) into v_active_count
  from public.borrowings
  where user_id = v_user_id
    and status in ('pending', 'active', 'return_requested', 'overdue');

  if v_active_count >= 5 then
    raise exception 'Borrowing limit reached (5 active books maximum)';
  end if;

  -- Prevent duplicate active/pending borrowing for the same book
  if exists (
    select 1
    from public.borrowings
    where user_id = v_user_id
      and book_id = p_book_id
      and status in ('pending', 'active', 'return_requested', 'overdue')
  ) then
    raise exception 'You already have an active or pending borrowing for this book';
  end if;

  -- Lock the book row to prevent race conditions
  select exists(select 1 from public.books where id = p_book_id for update) into v_book_exists;
  if not v_book_exists then
    raise exception 'Book not found';
  end if;

  select
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='available_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='availability')
  into v_has_avail_copies, v_has_availability;

  if v_has_avail_copies then
    execute 'select available_copies from public.books where id = $1'
      into v_avail_copies
      using p_book_id;

    if v_avail_copies is null or v_avail_copies <= 0 then
      raise exception 'No copies currently available';
    end if;

    if v_has_availability then
      execute 'update public.books set available_copies = available_copies - 1, availability = (available_copies - 1 > 0) where id = $1'
        using p_book_id;
    else
      execute 'update public.books set available_copies = available_copies - 1 where id = $1'
        using p_book_id;
    end if;
  elsif v_has_availability then
    execute 'select availability from public.books where id = $1'
      into v_is_available
      using p_book_id;

    if v_is_available is not true then
      raise exception 'Book is currently checked out';
    end if;

    execute 'update public.books set availability = false where id = $1'
      using p_book_id;
  else
    raise exception 'Books table has no recognized availability column';
  end if;

  insert into public.borrowings (user_id, book_id, status)
  values (v_user_id, p_book_id, 'active')
  returning * into v_record;

  return v_record;
end;
$$;

revoke all on function public.borrow_book(uuid) from public;
grant execute on function public.borrow_book(uuid) to authenticated;

-- 3. Student Request Return RPC
create or replace function public.request_return_book(p_borrowing_id uuid)
returns public.borrowings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.borrowings;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.borrowings
  set status = 'return_requested'
  where id = p_borrowing_id
    and user_id = auth.uid()
    and status in ('active', 'overdue')
  returning * into v_record;

  if v_record is null then
    raise exception 'Borrowing record not found or not eligible for return';
  end if;

  return v_record;
end;
$$;

revoke all on function public.request_return_book(uuid) from public;
grant execute on function public.request_return_book(uuid) to authenticated;

-- 4. Student Renew Borrowing RPC (+7 days, max 2 renewals)
create or replace function public.renew_borrowing(p_borrowing_id uuid)
returns public.borrowings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.borrowings;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.borrowings
  set due_date = due_date + interval '7 days',
      renewed_count = renewed_count + 1
  where id = p_borrowing_id
    and user_id = auth.uid()
    and status = 'active'
    and renewed_count < 2
  returning * into v_record;

  if v_record is null then
    raise exception 'Renewal unavailable (max 2 renewals reached or loan not active)';
  end if;

  return v_record;
end;
$$;

revoke all on function public.renew_borrowing(uuid) from public;
grant execute on function public.renew_borrowing(uuid) to authenticated;

-- 5. Admin Process Return RPC (restores numeric or boolean availability atomically)
create or replace function public.process_book_return(p_borrowing_id uuid)
returns public.borrowings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.borrowings;
  v_has_avail_copies boolean;
  v_has_availability boolean;
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin privileges required';
  end if;

  update public.borrowings
  set status = 'returned',
      return_date = now()
  where id = p_borrowing_id
    and status <> 'returned'
  returning * into v_record;

  if v_record is null then
    raise exception 'Record not found or already returned';
  end if;

  select
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='available_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='availability')
  into v_has_avail_copies, v_has_availability;

  if v_has_avail_copies then
    if v_has_availability then
      execute 'update public.books set available_copies = least(total_copies, available_copies + 1), availability = true where id = $1'
        using v_record.book_id;
    else
      execute 'update public.books set available_copies = least(total_copies, available_copies + 1) where id = $1'
        using v_record.book_id;
    end if;
  elsif v_has_availability then
    execute 'update public.books set availability = true where id = $1'
      using v_record.book_id;
  end if;

  return v_record;
end;
$$;

revoke all on function public.process_book_return(uuid) from public;
grant execute on function public.process_book_return(uuid) to authenticated;
