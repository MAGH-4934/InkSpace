-- Restore the least-privilege table grants required by InkSpace's existing RLS policies.
-- RLS remains enabled on every table; these grants do not bypass row-level policies.

-- Public author profiles and tag metadata are readable under existing SELECT policies.
grant select on table public.profiles to anon, authenticated;
grant select on table public.tags to anon, authenticated;
grant select on table public.article_tags to anon, authenticated;
grant select on table public.comments to anon, authenticated;

-- Authenticated contributors/editors rely on the existing ownership/editor policies.
grant insert, update, delete on table public.tags to authenticated;
grant insert, update, delete on table public.article_tags to authenticated;
grant insert, update, delete on table public.comments to authenticated;

-- Newsletter subscriptions are intentionally public inserts only.
grant insert on table public.newsletter_subscribers to anon, authenticated;

-- Bookmark operations are scoped by the existing per-user RLS policies.
grant select, insert, delete on table public.bookmarks to authenticated;
