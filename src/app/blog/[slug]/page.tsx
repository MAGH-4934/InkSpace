import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addComment } from "@/app/actions";
import { getProfileDisplayName } from "@/lib/profile";

type ArticlePageProps = { params: Promise<{ slug: string }> };
type ArticleTag = { tags: { name: string; slug: string } };

function ArticleBody({ content }: { content: string }) {
  return <div className="space-y-6">{content.split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => {
    const imageMatch = paragraph.trim().match(/^!\[([^\]]*)\]\((https?:\/\/[^)]+)\)$/);
    return imageMatch
      ? <figure key={index} className="my-8"><img src={imageMatch[2]} alt={imageMatch[1]} className="max-h-[620px] w-full rounded-2xl object-contain" /></figure>
      : <p key={index} className="whitespace-pre-wrap">{paragraph}</p>;
  })}</div>;
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const db = await createClient();
  const { data: article } = await db.from("articles")
    .select("*,categories(name,slug),article_tags(tags(name,slug))")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (!article) notFound();

  const [{ data: author }, { data: comments }] = await Promise.all([
    db.from("profiles").select("display_name,bio").eq("id", article.author_id).maybeSingle(),
    db.from("comments").select("id,body,created_at,user_id").eq("article_id", article.id).eq("is_approved", true).order("created_at"),
  ]);
  const commenterIds = [...new Set((comments ?? []).map((comment) => comment.user_id))];
  const { data: commenterProfiles } = commenterIds.length
    ? await db.from("profiles").select("id,display_name").in("id", commenterIds)
    : { data: [] as { id: string; display_name: string | null }[] };
  const commenterNames = new Map((commenterProfiles ?? []).map((profile) => [profile.id, profile.display_name]));

  return (
    <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-14 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">{article.categories?.name || "Journal"}</p>
      <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">{article.title}</h1>
      <p className="mt-5 text-sm text-ink-faint">By {getProfileDisplayName(author, "InkSpace contributor")} · {article.published_at ? new Date(article.published_at).toLocaleDateString() : ""}</p>
      {article.cover_image_url && <img src={article.cover_image_url} alt="" className="mt-9 max-h-[480px] w-full rounded-2xl object-cover" />}
      <article className="prose prose-lg mt-10 max-w-none font-serif dark:prose-invert">
        {article.excerpt && <p className="lead">{article.excerpt}</p>}
        <ArticleBody content={String(article.content ?? "")} />
      </article>
      <div className="mt-10 flex flex-wrap gap-2">{(article.article_tags as ArticleTag[] | null)?.map(({ tags }) => <a key={tags.slug} href={`/tags/${tags.slug}`} className="rounded-full border border-rule px-3 py-1 text-xs">#{tags.name}</a>)}</div>
      <section id="comments" className="mt-16 border-t border-rule pt-10">
        <h2 className="font-display text-3xl">Conversation</h2>
        <p className="mt-2 text-sm text-ink-muted">Comments are reviewed before appearing publicly.</p>
        <form action={addComment} className="mt-5 space-y-3">
          <input type="hidden" name="article_id" value={article.id} />
          <textarea name="body" required minLength={1} maxLength={5000} placeholder="Add a thoughtful comment…" className="min-h-28 w-full rounded-xl border border-rule bg-paper-raised p-4" />
          <button className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-ink">Submit comment</button>
        </form>
        <div className="mt-8 space-y-5">{(comments ?? []).map((comment) => <div key={comment.id} className="border-b border-rule pb-5"><p className="text-sm font-semibold">{getProfileDisplayName({ display_name: commenterNames.get(comment.user_id) }, "Reader")}</p><p className="mt-2 whitespace-pre-wrap text-ink-muted">{comment.body}</p></div>)}</div>
      </section>
    </main>
  );
}
