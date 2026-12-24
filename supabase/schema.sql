-- Dicciunariu — Supabase setup (tables, Row Level Security, storage buckets).
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run again: it drops and recreates only the policies, never your data.

-- 1. The admin list ------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 2. Corrected words -----------------------------------------------------
create table if not exists public.word_edits (
  id uuid primary key default gen_random_uuid(),
  headword_key text not null unique,   -- "A|abalu" (letter | original 2018 headword)
  letter text not null,
  headword_orig text not null,
  headword text,                        -- corrected spelling, empty = keep 2018
  definitions jsonb,                    -- ["first", "second"], empty = keep 2018
  pronunciation text,
  ipa text,                             -- optional IPA override without slashes
  pos text,
  updated_at timestamptz not null default now()
);

alter table public.word_edits enable row level security;

drop policy if exists "word_edits public read" on public.word_edits;
create policy "word_edits public read" on public.word_edits
  for select to anon, authenticated using (true);

drop policy if exists "word_edits admin insert" on public.word_edits;
create policy "word_edits admin insert" on public.word_edits
  for insert to authenticated with check (public.is_admin());

drop policy if exists "word_edits admin update" on public.word_edits;
create policy "word_edits admin update" on public.word_edits
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "word_edits admin delete" on public.word_edits;
create policy "word_edits admin delete" on public.word_edits
  for delete to authenticated using (public.is_admin());

-- 3. Images for words ----------------------------------------------------
create table if not exists public.word_images (
  id uuid primary key default gen_random_uuid(),
  headword_key text not null,
  storage_path text not null,
  caption text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists word_images_key_idx on public.word_images (headword_key, sort_order);

alter table public.word_images enable row level security;

drop policy if exists "word_images public read" on public.word_images;
create policy "word_images public read" on public.word_images
  for select to anon, authenticated using (true);

drop policy if exists "word_images admin insert" on public.word_images;
create policy "word_images admin insert" on public.word_images
  for insert to authenticated with check (public.is_admin());

drop policy if exists "word_images admin update" on public.word_images;
create policy "word_images admin update" on public.word_images
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "word_images admin delete" on public.word_images;
create policy "word_images admin delete" on public.word_images
  for delete to authenticated using (public.is_admin());

-- 4. Blog posts ----------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text not null default '',
  cover_image text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists posts_published_idx on public.posts (published, published_at desc);

alter table public.posts enable row level security;

-- Readers see published posts only; the admin sees drafts too.
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts
  for select to anon, authenticated using (published = true or public.is_admin());

drop policy if exists "posts admin insert" on public.posts;
create policy "posts admin insert" on public.posts
  for insert to authenticated with check (public.is_admin());

drop policy if exists "posts admin update" on public.posts;
create policy "posts admin update" on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "posts admin delete" on public.posts;
create policy "posts admin delete" on public.posts
  for delete to authenticated using (public.is_admin());

-- 5. Storage buckets (public read, admin write) --------------------------
insert into storage.buckets (id, name, public)
values ('word-images', 'word-images', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('blog-images', 'blog-images', true)
on conflict (id) do update set public = true;

drop policy if exists "word images public read" on storage.objects;
create policy "word images public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'word-images');

drop policy if exists "word images admin insert" on storage.objects;
create policy "word images admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'word-images' and public.is_admin());

drop policy if exists "word images admin update" on storage.objects;
create policy "word images admin update" on storage.objects
  for update to authenticated using (bucket_id = 'word-images' and public.is_admin())
  with check (bucket_id = 'word-images' and public.is_admin());

drop policy if exists "word images admin delete" on storage.objects;
create policy "word images admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'word-images' and public.is_admin());

drop policy if exists "blog images public read" on storage.objects;
create policy "blog images public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'blog-images');

drop policy if exists "blog images admin insert" on storage.objects;
create policy "blog images admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'blog-images' and public.is_admin());

drop policy if exists "blog images admin update" on storage.objects;
create policy "blog images admin update" on storage.objects
  for update to authenticated using (bucket_id = 'blog-images' and public.is_admin())
  with check (bucket_id = 'blog-images' and public.is_admin());

drop policy if exists "blog images admin delete" on storage.objects;
create policy "blog images admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'blog-images' and public.is_admin());

-- 6. Create the one admin user ------------------------------------------
-- a) Dashboard → Authentication → Users → Add user: your email + a strong password.
--    Turn OFF "Allow new users to sign up" in Authentication → Providers → Email.
-- b) Put that email here, then run this line:
--
-- insert into public.admins (user_id, email)
-- select id, email from auth.users where email = 'you@example.com'
-- on conflict (user_id) do nothing;

-- 5. Translator corrections ---------------------------------------------
create table if not exists public.translation_corrections (
  id uuid primary key default gen_random_uuid(),
  local_id text unique,
  created_at timestamptz not null default now(),
  input text not null,
  direction text,
  output text,
  corrected text not null,
  note text
);

alter table public.translation_corrections enable row level security;

drop policy if exists "translation_corrections admin read" on public.translation_corrections;
create policy "translation_corrections admin read" on public.translation_corrections
  for select to authenticated using (public.is_admin());

drop policy if exists "translation_corrections admin insert" on public.translation_corrections;
create policy "translation_corrections admin insert" on public.translation_corrections
  for insert to authenticated with check (public.is_admin());

drop policy if exists "translation_corrections admin update" on public.translation_corrections;
create policy "translation_corrections admin update" on public.translation_corrections
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "translation_corrections admin delete" on public.translation_corrections;
create policy "translation_corrections admin delete" on public.translation_corrections
  for delete to authenticated using (public.is_admin());

-- Table privileges for signed-in users; the RLS policies above still decide
-- which rows they can touch.
grant select, insert, update, delete on public.translation_corrections to authenticated;

-- Word additions: a word_edits row can add a new headword, not only correct
-- an existing one.
alter table public.word_edits add column if not exists is_addition boolean not null default false;
alter table public.word_edits add column if not exists source text;
-- Admin IPA override (displayed IPA and built-in IPA fallback audio).
alter table public.word_edits add column if not exists ipa text;
