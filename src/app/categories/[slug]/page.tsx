import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArticleCard } from "@/components/article-card";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await createClient();
  const { data: category } = await db.from("categories").select("id,name,description").eq("slug", slug).maybeSingle();
  if (!category) notFound();

  const { data: articles } = await db.from("articles")
    .select("id,author_id,title,slug,excerpt,cover_image_url,published_at,categories(name,slug)")
    .eq("category_id", category.id).eq("status", "published").order("published_at", { ascending: false });
  const authorIds = [...new Set((articles ?? []).map((article) => article.author_id))];
  const { data: profiles } = authorIds.length
    ? await db.from("profiles").select("id,display_name").in("id", authorIds)
    : { data: [] as { id: string; display_name: string | null }[] };
  const authorNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
  const cards = (articles ?? []).map((article) => ({ ...article, profiles: { display_name: authorNames.get(article.author_id) ?? null } }));

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-7xl px-5 py-16 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Category</p>
      <h1 className="mt-3 font-display text-5xl">{category.name}</h1>
      <p className="mt-3 font-serif text-xl text-ink-muted">{category.description}</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{cards.map((article) => <ArticleCard key={article.id} article={article as never} />)}</div>
    </main>
  );
}
