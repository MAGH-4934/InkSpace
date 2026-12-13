import { getProfileDisplayName } from "@/lib/profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reviewArticle } from "@/app/actions";

type AdminPageProps = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function Admin({ searchParams }: AdminPageProps) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");

  const { data: roles, error: rolesError } = await db
    .from("user_roles").select("role").eq("user_id", user.id);
  if (rolesError || !roles?.some((item) => item.role === "admin" || item.role === "editor")) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  // Fetch article rows independently from profiles. This avoids a fragile
  // PostgREST embedded relationship dependency in the editorial queue.
  const { data: pending, error: pendingError } = await db
    .from("articles")
    .select("id,author_id,title,excerpt,content,cover_image_url,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  let authorNames = new Map<string, string>();
  let profileError: string | null = null;
  if (pending?.length) {
    const authorIds = [...new Set(pending.map((article) => article.author_id))];
    const { data: profiles, error } = await db
      .from("profiles").select("id,display_name").in("id", authorIds);
    if (error) profileError = error.message;
    authorNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name || "Contributor"]));
  }

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-5xl px-5 py-16">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Editorial workspace</p>
      <h1 className="mt-3 font-display text-5xl">Review submissions</h1>
      <p className="mt-3 max-w-2xl text-sm text-ink-muted">
        Read each complete submission before deciding whether it is ready to appear publicly on InkSpace.
        Contributors can see the decision in their dashboard.
      </p>

      {params.error && <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-sm text-red-800">{params.error}</p>}
      {params.message && <p role="status" className="mt-6 rounded-lg bg-green-100 p-3 text-sm text-green-800">{params.message}</p>}
      {pendingError && <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-sm text-red-800">Unable to load submissions: {pendingError.message}</p>}
      {profileError && <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-sm text-red-800">Unable to load contributor names: {profileError}</p>}

      <div className="mt-8 space-y-5">
        {pending?.map((article) => (
          <article key={article.id} className="rounded-2xl border border-rule bg-paper-raised p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">Pending review</p>
            <h2 className="mt-2 font-display text-2xl">{article.title}</h2>
            <p className="mt-2 text-xs text-ink-faint">
              By {authorNames.get(article.author_id) || "Contributor"} · {new Date(article.created_at).toLocaleDateString()}
            </p>
            {article.cover_image_url && <img src={article.cover_image_url} alt="" className="mt-5 max-h-64 w-full rounded-xl object-cover" />}
            {article.excerpt && <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{article.excerpt}</p>}
            <div className="mt-5 rounded-xl border border-rule bg-paper p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink-faint">Full article</p>
              <div className="max-h-[36rem] overflow-y-auto space-y-4 break-words text-sm leading-7 text-ink">
                {String(article.content ?? "").split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => {
                  const imageMatch = paragraph.trim().match(/^!\[([^\]]*)\]\((https?:\/\/[^)]+)\)$/);
                  return imageMatch
                    ? <img key={index} src={imageMatch[2]} alt={imageMatch[1]} className="max-h-96 w-full rounded-xl object-contain" />
                    : <p key={index} className="whitespace-pre-wrap">{paragraph}</p>;
                })}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <form action={reviewArticle}>
                <input type="hidden" name="article_id" value={article.id} />
                <button name="decision" value="approve" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink">Approve and publish</button>
              </form>
              <form action={reviewArticle}>
                <input type="hidden" name="article_id" value={article.id} />
                <button name="decision" value="reject" className="rounded-full border border-rule px-5 py-2.5 text-sm font-semibold">Reject submission</button>
              </form>
            </div>
          </article>
        ))}
        {!pendingError && !pending?.length && (
          <div className="rounded-2xl border border-dashed border-rule p-10 text-center">
            <h2 className="font-display text-2xl">All caught up.</h2>
            <p className="mt-2 text-sm text-ink-muted">There are no articles waiting for editorial review.</p>
          </div>
        )}
      </div>
    </main>
  );
}
