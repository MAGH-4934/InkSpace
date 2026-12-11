-- InkSpace initial Supabase schema
-- Run once in Supabase SQL Editor for a brand-new project.

create extension if not exists pgcrypto;

-- Roles are intentionally not user-editable. New accounts receive contributor.
create type public.app_role as enum ('contributor', 'editor', 'admin');
create type public.article_status as enum ('draft', 'pending', 'published', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  username text unique,
  bio text,
  avatar_url text,
  website text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'contributor',
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  cover_image_url text,
  status public.article_status not null default 'draft',
  featured boolean not null default false,
  view_count bigint not null default 0 check (view_count >= 0),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.article_tags (
  article_id uuid not null references public.articles(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (article_id, tag_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index articles_status_published_idx on public.articles(status, published_at desc);
create index articles_author_idx on public.articles(author_id);
create index articles_category_idx on public.articles(category_id);
create index comments_article_approved_idx on public.comments(article_id, is_approved, created_at);
create index article_tags_tag_idx on public.article_tags(tag_id);

-- A small helper avoids recursive queries against user_roles in RLS policies.
create or replace function public.has_role(check_user_id uuid, check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = check_user_id and role = check_role
  );
$$;

create or replace function public.is_editor_or_admin(check_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = check_user_id and role in ('editor', 'admin')
  );
$$;

-- Automatically create a profile and contributor role for each new Auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.user_roles (user_id, role)
  values (new.id, 'contributor');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep updated_at current for editable records.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
create trigger articles_set_updated_at before update on public.articles
for each row execute procedure public.set_updated_at();
create trigger comments_set_updated_at before update on public.comments
for each row execute procedure public.set_updated_at();

-- Enable Row Level Security on every application table.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.articles enable row level security;
alter table public.article_tags enable row level security;
alter table public.comments enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.bookmarks enable row level security;

-- Profiles
create policy "Profiles are publicly readable" on public.profiles
for select using (true);
create policy "Users update their own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Roles: users can see their own roles; editors/admins can see all. No client role writes.
create policy "Users read their own roles" on public.user_roles
for select to authenticated
using (user_id = auth.uid() or public.is_editor_or_admin(auth.uid()));

-- Categories and tags are public to read; only editors/admins manage them.
create policy "Categories are public" on public.categories for select using (true);
create policy "Editors manage categories" on public.categories
for all to authenticated
using (public.is_editor_or_admin(auth.uid()))
with check (public.is_editor_or_admin(auth.uid()));
create policy "Tags are public" on public.tags for select using (true);
create policy "Editors manage tags" on public.tags
for all to authenticated
using (public.is_editor_or_admin(auth.uid()))
with check (public.is_editor_or_admin(auth.uid()));

-- Articles: everyone reads published posts; authors see their own; editors/admins see all.
create policy "Read published or permitted articles" on public.articles
for select
using (
  status = 'published'
  or author_id = auth.uid()
  or public.is_editor_or_admin(auth.uid())
);
create policy "Contributors create their own articles" on public.articles
for insert to authenticated
with check (author_id = auth.uid() and status in ('draft', 'pending'));
create policy "Authors edit their own unpublished articles" on public.articles
for update to authenticated
using (author_id = auth.uid() and status in ('draft', 'pending', 'rejected'))
with check (author_id = auth.uid() and status in ('draft', 'pending', 'rejected'));
create policy "Editors manage all articles" on public.articles
for all to authenticated
using (public.is_editor_or_admin(auth.uid()))
with check (public.is_editor_or_admin(auth.uid()));

-- Article/tag links follow visibility and ownership of the related article.
create policy "Read tags for visible articles" on public.article_tags
for select using (
  exists (
    select 1 from public.articles a
    where a.id = article_id
      and (a.status = 'published' or a.author_id = auth.uid() or public.is_editor_or_admin(auth.uid()))
  )
);
create policy "Authors manage tags on their own articles" on public.article_tags
for all to authenticated
using (
  exists (select 1 from public.articles a where a.id = article_id and a.author_id = auth.uid() and a.status in ('draft','pending','rejected'))
  or public.is_editor_or_admin(auth.uid())
)
with check (
  exists (select 1 from public.articles a where a.id = article_id and a.author_id = auth.uid() and a.status in ('draft','pending','rejected'))
  or public.is_editor_or_admin(auth.uid())
);

-- Comments: only approved comments are public; signed-in users may comment on published articles.
create policy "Read approved comments or own comments" on public.comments
for select
using (is_approved = true or user_id = auth.uid() or public.is_editor_or_admin(auth.uid()));
create policy "Signed-in users comment on published articles" on public.comments
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (select 1 from public.articles a where a.id = article_id and a.status = 'published')
);
create policy "Users edit their own unapproved comments" on public.comments
for update to authenticated
using (user_id = auth.uid() and is_approved = false)
with check (user_id = auth.uid() and is_approved = false);
create policy "Users delete own comments and editors moderate" on public.comments
for delete to authenticated
using (user_id = auth.uid() or public.is_editor_or_admin(auth.uid()));
create policy "Editors moderate comments" on public.comments
for update to authenticated
using (public.is_editor_or_admin(auth.uid()))
with check (public.is_editor_or_admin(auth.uid()));

-- Newsletter: anyone can subscribe; no public reads or updates.
create policy "Anyone can subscribe to newsletter" on public.newsletter_subscribers
for insert to anon, authenticated
with check (is_active = true);

-- Bookmarks are private to their owner.
create policy "Users read their own bookmarks" on public.bookmarks
for select to authenticated using (user_id = auth.uid());
create policy "Users create their own bookmarks" on public.bookmarks
for insert to authenticated with check (user_id = auth.uid());
create policy "Users delete their own bookmarks" on public.bookmarks
for delete to authenticated using (user_id = auth.uid());

-- Storage buckets. Public read; authenticated uploads must be inside a folder named with their user UUID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('article-images', 'article-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Public can view article images" on storage.objects
for select using (bucket_id in ('article-images', 'avatars'));
create policy "Users upload their own article images" on storage.objects
for insert to authenticated
with check (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update their own article images" on storage.objects
for update to authenticated
using (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own article images" on storage.objects
for delete to authenticated
using (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users upload their own avatars" on storage.objects
for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update their own avatars" on storage.objects
for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own avatars" on storage.objects
for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Starter categories; safe to run once on a fresh project.
insert into public.categories (name, slug, description) values
  ('Technology', 'technology', 'Ideas and developments shaping our digital world.'),
  ('Culture', 'culture', 'Stories about people, creativity, and society.'),
  ('Ideas', 'ideas', 'Essays, perspectives, and thoughtful conversations.')
on conflict (slug) do nothing;
