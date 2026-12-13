-- Add indexes for foreign-key columns that are not covered by an
-- existing leading-column index. These help deletes/updates on parent rows
-- and common lookups without changing access behavior.
CREATE INDEX IF NOT EXISTS bookmarks_article_id_idx
  ON public.bookmarks (article_id);

CREATE INDEX IF NOT EXISTS comments_user_id_idx
  ON public.comments (user_id);
