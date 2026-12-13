import { createClient } from "@/lib/supabase/server";
import { ArticleCard } from "@/components/article-card";

export const metadata = { title: "Stories" };

export default async function BlogPage() {
  const db = await createClient();
  const { data: articles } = await db.from("articles")
    .select("id,author_id,title,slug,excerpt,cover_image_url,published_at,categories(name,slug)")
    .eq("status", "published").order("published_at", { ascending: false });
  const authorIds = [...new Set((articles ?? []).map((article) => article.author_id))];
  const { data: profiles } = authorIds.length
    ? await db.from("profiles").select("id,display_name").in("id", authorIds)
    : { data: [] as { id: string; display_name: string | null }[] };
  const authorNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
  const cards = (articles ?? []).map((article) => ({ ...article, profiles: { display_name: authorNames.get(article.author_id) ?? null } }));

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-7xl px-5 py-16 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">The journal</p>
      <h1 className="mt-3 font-display text-5xl">All stories</h1>
      <p className="mt-3 max-w-xl font-serif text-xl text-ink-muted">Ideas, perspectives and discoveries from the InkSpace community.</p>
      {cards.length ? <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{cards.map((article) => <ArticleCard key={article.id} article={article as never} />)}</div> : <p className="mt-10 rounded-xl border border-dashed border-rule p-8 text-ink-muted">No published stories yet. Check back soon.</p>}
    </main>
  );
}
