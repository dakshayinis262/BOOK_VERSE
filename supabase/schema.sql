-- BookVerse V30 Supabase Schema, RLS Policies & Atomic RPCs

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  avatar_url text,
  college text,
  department text,
  academic_year text,
  preferred_subjects text[] default '{}',
  reading_interests text[] default '{}',
  favorite_categories text[] default '{}',
  reading_goals text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.get_my_profile_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

drop policy if exists "Users can view own profile or admins view all" on public.profiles;
drop policy if exists "Users can update own non-role fields" on public.profiles;
drop policy if exists "Users can insert own student profile" on public.profiles;

create policy "Users can view own profile or admins view all"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "Users can insert own student profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id and role = 'student');

create policy "Users can update own non-role fields"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_profile_role());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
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

-- 2. Books
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  category text not null,
  subjects text[] default '{}',
  description text not null default '',
  isbn text,
  published_year int not null default 2024,
  cover_url text not null default '',
  total_copies int not null default 1 check (total_copies >= 0),
  available_copies int not null default 1 check (available_copies >= 0 and available_copies <= total_copies),
  average_rating numeric(3,2) not null default 0,
  total_reviews int not null default 0,
  difficulty text check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  created_at timestamptz not null default now()
);

grant select on table public.books to anon, authenticated;
grant insert, update, delete on table public.books to authenticated;

alter table public.books enable row level security;

drop policy if exists "Anyone can read books" on public.books;
drop policy if exists "Only admins can modify books" on public.books;

create policy "Anyone can read books" on public.books for select to anon, authenticated using (true);
create policy "Only admins can modify books" on public.books for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Wishlists
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  priority text default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  custom_tag text,
  created_at timestamptz not null default now(),
  unique(user_id, book_id)
);

alter table public.wishlists enable row level security;
create policy "Users manage own wishlist" on public.wishlists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Borrowings
create table if not exists public.borrowings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  status text not null default 'active'
    check (status in ('pending', 'active', 'return_requested', 'returned', 'overdue', 'rejected')),
  borrow_date timestamptz not null default now(),
  due_date timestamptz not null default (now() + interval '14 days'),
  return_date timestamptz,
  renewed_count int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.borrowings enable row level security;
create policy "Students view own borrowings, admins view all" on public.borrowings for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- 5. Reservations
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  status text not null default 'waiting'
    check (status in ('waiting', 'available', 'fulfilled', 'cancelled', 'expired')),
  queue_position int not null default 1,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.reservations enable row level security;
create policy "Users view own reservations or admins view all" on public.reservations for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Users cancel own reservations" on public.reservations for update
  using (auth.uid() = user_id or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 6. Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  helpful_votes int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique(user_id, book_id)
);

alter table public.reviews enable row level security;
create policy "Anyone can read reviews" on public.reviews for select using (true);
create policy "Users manage own reviews" on public.reviews for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
create policy "Users manage own notifications" on public.notifications for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Learning Paths
create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal text not null,
  skill_level text not null check (skill_level in ('Beginner', 'Intermediate', 'Advanced')),
  milestones jsonb not null default '[]',
  source text not null default 'curated',
  created_at timestamptz not null default now()
);

alter table public.learning_paths enable row level security;
create policy "Users manage own learning paths" on public.learning_paths for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Curated Collections
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  tag text not null,
  is_faculty_list boolean not null default false,
  course_code text,
  book_ids text[] not null default '{}',
  is_public boolean not null default true,
  created_by text not null,
  created_at timestamptz not null default now()
);

alter table public.collections enable row level security;
create policy "Anyone can read public collections" on public.collections for select using (is_public = true);
create policy "Admins manage collections" on public.collections for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 10. Book Resource Requests
create table if not exists public.book_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  author text not null,
  isbn text,
  reason text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'ordered', 'acquired', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);

alter table public.book_requests enable row level security;
create policy "Users view own requests or admins view all" on public.book_requests for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Users insert own requests" on public.book_requests for insert
  with check (auth.uid() = user_id);
create policy "Admins update requests" on public.book_requests for update
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Atomic RPCs
create or replace function public.borrow_book(p_book_id uuid)
returns public.borrowings language plpgsql security definer as $$
declare
  v_user_id uuid := auth.uid();
  v_avail int;
  v_active_count int;
  v_record public.borrowings;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;

  select count(*) into v_active_count from public.borrowings
  where user_id = v_user_id and status in ('pending', 'active', 'return_requested', 'overdue');
  if v_active_count >= 5 then
    raise exception 'Borrowing limit reached (5 active books maximum)';
  end if;

  if exists (
    select 1 from public.borrowings
    where user_id = v_user_id and book_id = p_book_id
      and status in ('pending', 'active', 'return_requested', 'overdue')
  ) then
    raise exception 'You already have an active or pending borrowing for this book';
  end if;

  select available_copies into v_avail from public.books where id = p_book_id for update;
  if v_avail is null or v_avail <= 0 then
    raise exception 'No copies currently available';
  end if;

  update public.books set available_copies = available_copies - 1 where id = p_book_id;

  insert into public.borrowings (user_id, book_id, status)
  values (v_user_id, p_book_id, 'active')
  returning * into v_record;

  return v_record;
end;
$$;

create or replace function public.request_return_book(p_borrowing_id uuid)
returns public.borrowings language plpgsql security definer as $$
declare v_record public.borrowings;
begin
  update public.borrowings set status = 'return_requested'
  where id = p_borrowing_id and user_id = auth.uid() and status in ('active', 'overdue')
  returning * into v_record;
  if v_record is null then raise exception 'Borrowing record not found or not eligible'; end if;
  return v_record;
end;
$$;

create or replace function public.renew_borrowing(p_borrowing_id uuid)
returns public.borrowings language plpgsql security definer as $$
declare v_record public.borrowings;
begin
  update public.borrowings
  set due_date = due_date + interval '7 days', renewed_count = renewed_count + 1
  where id = p_borrowing_id and user_id = auth.uid() and status = 'active' and renewed_count < 2
  returning * into v_record;
  if v_record is null then raise exception 'Renewal unavailable (max 2 renewals reached)'; end if;
  return v_record;
end;
$$;

create or replace function public.process_book_return(p_borrowing_id uuid)
returns public.borrowings language plpgsql security definer as $$
declare v_record public.borrowings;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Admin privileges required';
  end if;

  update public.borrowings set status = 'returned', return_date = now()
  where id = p_borrowing_id and status <> 'returned'
  returning * into v_record;

  if v_record is null then raise exception 'Record not found or already returned'; end if;

  update public.books
  set available_copies = least(total_copies, available_copies + 1)
  where id = v_record.book_id;

  return v_record;
end;
$$;

create or replace function public.reserve_book(p_book_id uuid)
returns public.reservations language plpgsql security definer as $$
declare
  v_user_id uuid := auth.uid();
  v_pos int;
  v_record public.reservations;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;

  if exists (
    select 1 from public.reservations
    where user_id = v_user_id and book_id = p_book_id and status in ('waiting', 'available')
  ) then
    raise exception 'You already have an active reservation for this book';
  end if;

  select coalesce(max(queue_position), 0) + 1 into v_pos
  from public.reservations where book_id = p_book_id and status = 'waiting';

  insert into public.reservations (user_id, book_id, status, queue_position, expires_at)
  values (v_user_id, p_book_id, 'waiting', v_pos, now() + interval '7 days')
  returning * into v_record;

  return v_record;
end;
$$;

create or replace function public.vote_review_helpful(p_review_id uuid)
returns int language plpgsql security definer as $$
declare v_votes int;
begin
  update public.reviews set helpful_votes = helpful_votes + 1 where id = p_review_id returning helpful_votes into v_votes;
  return coalesce(v_votes, 0);
end;
$$;
