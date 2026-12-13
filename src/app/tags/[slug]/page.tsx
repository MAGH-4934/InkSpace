import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArticleCard } from "@/components/article-card";

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await createClient();
  const { data: tag } = await db.from("tags").select("id,name").eq("slug", slug).maybeSingle();
  if (!tag) notFound();

  const { data: links } = await db
    .from("article_tags")
    .select("articles!inner(id,title,slug,excerpt,cover_image_url,published_at,status,profiles(display_name),categories(name,slug))")
    .eq("tag_id", tag.id)
    .eq("articles.status", "published");

  // Supabase returns the nested article relation as an array for this join.
  // Normalize its nested profile/category relations to the shape ArticleCard uses.
  const items = (links ?? []).flatMap((link) =>
    (link.articles ?? []).map((article) => ({
      ...article,
      profiles: Array.isArray(article.profiles) ? article.profiles[0] ?? null : article.profiles,
      categories: Array.isArray(article.categories) ? article.categories[0] ?? null : article.categories,
    })),
  );

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-7xl px-5 py-16 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Tagged</p>
      <h1 className="mt-3 font-display text-5xl">#{tag.name}</h1>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((article) => <ArticleCard key={article.id} article={article} />)}
      </div>
    </main>
  );
}
