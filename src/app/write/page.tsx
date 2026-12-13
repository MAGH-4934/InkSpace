import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveArticle } from "@/app/actions";
import ArticleContentEditor from "@/components/article-content-editor";

export default async function Write({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");

  const { data: categories, error: categoriesError } = await db
    .from("categories").select("id,name").order("name");
  const params = await searchParams;

  return (
    <main id="main" className="mx-auto min-h-[65vh] w-full max-w-3xl px-5 py-14">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Contributor studio</p>
      <h1 className="mt-3 font-display text-5xl">Write a story</h1>
      <p className="mt-3 text-sm text-ink-muted">Save a draft or submit it for editorial review before publication.</p>
      {params.error && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">{params.error}</p>}
      {categoriesError && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">Unable to load categories: {categoriesError.message}</p>}
      <form action={saveArticle} className="mt-8 space-y-5">
        <label className="block text-sm font-medium">Title
          <input name="title" required minLength={4} className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-4 text-lg" />
        </label>
        <label className="block text-sm font-medium">Short excerpt
          <textarea name="excerpt" rows={2} className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-4" />
        </label>
        <label className="block text-sm font-medium">Category
          <select name="category_id" className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3">
            <option value="">Choose a category</option>
            {categories?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <ArticleContentEditor userId={user.id} />
        <div className="flex flex-wrap gap-3">
          <button name="intent" value="draft" className="rounded-full border border-rule px-6 py-3 text-sm font-semibold">Save draft</button>
          <button name="intent" value="submit" className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-ink">Submit for review</button>
        </div>
      </form>
    </main>
  );
}
