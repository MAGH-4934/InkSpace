import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArticleCard } from "@/components/article-card";

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await createClient();
  const { data: tag } = await db.from("tags").select("id,name").eq("slug", slug).maybeSingle();
  if (!tag) notFound();

  const { data: links } = await db.from("article_tags")
    .select("articles!inner(id,author_id,title,slug,excerpt,cover_image_url,published_at,status,categories(name,slug))")
    .eq("tag_id", tag.id).eq("articles.status", "published");
  const articles = (links ?? []).flatMap((link) => link.articles ?? []);
  const authorIds = [...new Set(articles.map((article) => article.author_id))];
  const { data: profiles } = authorIds.length
    ? await db.from("profiles").select("id,display_name").in("id", authorIds)
    : { data: [] as { id: string; display_name: string | null }[] };
  const authorNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
  const cards = articles.map((article) => ({ ...article, profiles: { display_name: authorNames.get(article.author_id) ?? null } }));

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-7xl px-5 py-16 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Tagged</p>
      <h1 className="mt-3 font-display text-5xl">#{tag.name}</h1>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{cards.map((article) => <ArticleCard key={article.id} article={article as never} />)}</div>
    </main>
  );
}
