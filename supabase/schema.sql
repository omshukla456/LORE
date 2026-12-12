-- LORE Production PostgreSQL + Supabase Auth Schema
-- Run this in your Supabase SQL Editor before deploying.

create extension if not exists "pgcrypto";

-- 1. Public Profiles & Custom Portfolio Config
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_emoji text default '✦',
  avatar_url text,
  banner_url text,
  bio text default '',
  tagline text default 'Curating everything that makes me, me.',
  location text default '',
  interests text[] default array['Anime', 'Movies', 'Music', 'Games'],
  social_links jsonb default '{}'::jsonb,
  anthem jsonb default null,
  quotes jsonb default '[]'::jsonb,
  portfolio_config jsonb not null default '{}'::jsonb,
  visibility text not null default 'public' check (visibility in ('public', 'unlisted', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Universal Library Entries
create table if not exists public.library_entries (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_id text not null,
  media_snapshot jsonb not null,
  personal_rating numeric(3,1) default 0,
  is_favourite boolean default false,
  status text not null default 'completed',
  notes text default '',
  review text default '',
  tags text[] default array[]::text[],
  collection_ids text[] default array[]::text[],
  visibility text not null default 'public' check (visibility in ('public', 'unlisted', 'private')),
  date_added date not null default current_date,
  updated_at timestamptz not null default now(),
  unique (user_id, media_id)
);

-- 3. Collections
create table if not exists public.collections (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  category text default 'mixed',
  tags text[] default array[]::text[],
  cover_media_id text,
  media_ids text[] default array[]::text[],
  layout text not null default 'editorial',
  visibility text not null default 'public',
  created_at timestamptz not null default now()
);

-- 4. Rankings
create table if not exists public.rankings (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  category text default 'mixed',
  max_items int default 5,
  items jsonb not null default '[]'::jsonb,
  honourable_mentions text[] default array[]::text[],
  cover_media_id text,
  visibility text not null default 'public',
  created_at timestamptz not null default now()
);

-- 5. Profile Guestbook
create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  author_username text not null,
  author_display_name text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.library_entries enable row level security;
alter table public.collections enable row level security;
alter table public.rankings enable row level security;
alter table public.guestbook_entries enable row level security;

-- RLS Policies: Profiles
create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (visibility = 'public' or auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- RLS Policies: Library Entries
create policy "Public library entries are viewable or owner"
  on public.library_entries for select
  using (visibility = 'public' or auth.uid() = user_id);

create policy "Users manage own library entries"
  on public.library_entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS Policies: Collections
create policy "Public collections viewable or owner"
  on public.collections for select
  using (visibility = 'public' or auth.uid() = user_id);

create policy "Users manage own collections"
  on public.collections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS Policies: Rankings
create policy "Public rankings viewable or owner"
  on public.rankings for select
  using (visibility = 'public' or auth.uid() = user_id);

create policy "Users manage own rankings"
  on public.rankings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS Policies: Guestbook
create policy "Guestbook viewable by all"
  on public.guestbook_entries for select
  using (true);

create policy "Authenticated users can sign guestbook"
  on public.guestbook_entries for insert
  with check (auth.role() = 'authenticated');

-- Automatic profile provisioning on Sign Up (Email or Google OAuth)
create or replace function public.handle_new_user()
returns trigger as $$
declare
  base_username text;
begin
  base_username := coalesce(
    new.raw_user_meta_data->>'username',
    regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9_]', '_', 'g')
  );
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    lower(base_username) || '_' || substr(new.id::text, 1, 4),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
