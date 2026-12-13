import { getProfileDisplayName } from "@/lib/profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reviewArticle } from "@/app/actions";

type AdminPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function Admin({ searchParams }: AdminPageProps) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");

  const { data: roles, error: rolesError } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (rolesError || !roles?.some((item) => item.role === "admin" || item.role === "editor")) {
    redirect("/dashboard");
  }

  const [{ data: pending, error: pendingError }, params] = await Promise.all([
    db.from("articles")
      .select("id,title,excerpt,content,created_at,profiles!articles_author_id_fkey(display_name)")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
    searchParams,
  ]);

  return (
    <main id="main" className="mx-auto min-h-[60vh] w-full max-w-5xl px-5 py-16">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Editorial workspace</p>
      <h1 className="mt-3 font-display text-5xl">Review submissions</h1>
      <p className="mt-3 max-w-2xl text-sm text-ink-muted">
        Read each complete submission before deciding whether it is ready to appear publicly on InkSpace.
        Contributors can see the decision in their dashboard.
      </p>

      {params.error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-sm text-red-800">
          {params.error}
        </p>
      )}
      {params.message && (
        <p role="status" className="mt-6 rounded-lg bg-green-100 p-3 text-sm text-green-800">
          {params.message}
        </p>
      )}
      {pendingError && (
        <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-sm text-red-800">
          Unable to load submissions: {pendingError.message}
        </p>
      )}

      <div className="mt-8 space-y-5">
        {pending?.length ? pending.map((article) => (
          <article key={article.id} className="rounded-2xl border border-rule bg-paper-raised p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">Pending review</p>
                <h2 className="mt-2 font-display text-2xl">{article.title}</h2>
                <p className="mt-2 text-xs text-ink-faint">
                  By {getProfileDisplayName(article.profiles, "Contributor")} ·{" "}
                  {new Date(article.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {article.excerpt && (
              <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                {article.excerpt}
              </p>
            )}

            <div className="mt-5 rounded-xl border border-rule bg-paper p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink-faint">
                Full article
              </p>
              <div className="max-h-[32rem] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-7 text-ink">
                {article.content}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <form action={reviewArticle}>
                <input type="hidden" name="article_id" value={article.id} />
                <button
                  name="decision"
                  value="approve"
                  className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
                >
                  Approve and publish
                </button>
              </form>
              <form action={reviewArticle}>
                <input type="hidden" name="article_id" value={article.id} />
                <button
                  name="decision"
                  value="reject"
                  className="rounded-full border border-rule px-5 py-2.5 text-sm font-semibold"
                >
                  Reject submission
                </button>
              </form>
            </div>
          </article>
        )) : !pendingError ? (
          <div className="rounded-2xl border border-dashed border-rule p-10 text-center">
            <h2 className="font-display text-2xl">All caught up.</h2>
            <p className="mt-2 text-sm text-ink-muted">There are no articles waiting for editorial review.</p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
