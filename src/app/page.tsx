import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ArticleCard } from "@/components/article-card";

export default async function Home() {
  const db = await createClient();
  const [{ data: categories }, { data: articles }] = await Promise.all([
    db.from("categories").select("id,name,slug,description").order("name"),
    // Avoid the ambiguous profiles embed that causes PostgREST HTTP 300.
    db.from("articles").select("id,author_id,title,slug,excerpt,cover_image_url,published_at,categories(name,slug)")
      .eq("status", "published").order("published_at", { ascending: false }).limit(6),
  ]);
  const authorIds = [...new Set((articles ?? []).map((article) => article.author_id))];
  const { data: profiles } = authorIds.length
    ? await db.from("profiles").select("id,display_name").in("id", authorIds)
    : { data: [] as { id: string; display_name: string | null }[] };
  const authorNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
  const cards = (articles ?? []).map((article) => ({
    ...article,
    profiles: { display_name: authorNames.get(article.author_id) ?? null },
  }));

  return (
    <main id="main" className="flex-1">
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
        <div>
          <p className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.22em] text-accent"><Sparkles className="size-4" /> Independent ideas. Thoughtful perspectives.</p>
          <h1 className="max-w-4xl font-display text-6xl leading-[.98] tracking-tight sm:text-8xl">Stories that make you <span className="italic text-accent">think.</span></h1>
          <p className="mt-8 max-w-xl font-serif text-xl leading-relaxed text-ink-muted sm:text-2xl">A home for curious minds exploring technology, culture, creativity and the ideas shaping tomorrow.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/blog" className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-ink">Explore stories <ArrowRight className="ml-1 inline size-4" /></Link>
            <Link href="/register" className="rounded-full border border-rule px-6 py-3 text-sm font-semibold">Become a contributor</Link>
          </div>
        </div>
        <div className="rounded-2xl border border-rule bg-paper-raised p-8 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-accent">The InkSpace journal</p>
          <p className="mt-16 border-l-2 border-accent pl-5 font-display text-4xl leading-tight">Good ideas deserve room to breathe.</p>
          <p className="mt-5 font-serif text-lg text-ink-muted">Read deeply. Stay curious. Join a community that values meaningful conversation.</p>
          <div className="mt-14 border-t border-rule pt-5 text-xs uppercase tracking-widest text-ink-faint">Read · Reflect · Respond</div>
        </div>
      </section>
      <section className="border-y border-rule bg-paper-raised">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="mb-7 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-accent">Browse by interest</p><h2 className="mt-2 font-display text-4xl">Explore topics</h2></div><Link href="/categories" className="text-sm font-semibold">All categories →</Link></div>
          <div className="grid gap-3 sm:grid-cols-3">{(categories ?? []).map((category) => <Link key={category.id} href={`/categories/${category.slug}`} className="rounded-xl border border-rule p-5 transition hover:border-accent"><h3 className="font-display text-2xl">{category.name}</h3><p className="mt-2 text-sm text-ink-muted">{category.description || "Explore stories in this topic."}</p></Link>)}</div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="mb-8 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-accent">Fresh perspectives</p><h2 className="mt-2 font-display text-4xl sm:text-5xl">Latest stories</h2></div><Link href="/blog" className="text-sm font-semibold">View all →</Link></div>
        {cards.length ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{cards.map((article) => <ArticleCard key={article.id} article={article as never} />)}</div> : <div className="rounded-2xl border border-dashed border-rule bg-paper-raised px-6 py-14 text-center"><h3 className="font-display text-3xl">The next chapter starts here.</h3><p className="mt-3 font-serif text-lg text-ink-muted">There are no published stories yet. Sign in as a contributor to prepare the first article.</p><Link href="/register" className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper">Join InkSpace</Link></div>}
      </section>
    </main>
  );
}
