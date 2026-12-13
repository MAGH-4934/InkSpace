"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { siteUrl } from "@/lib/env";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function configuredOrigin(value: string | undefined, assumeHttps = false) {
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `${assumeHttps ? "https" : "http"}://${value}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

async function getAuthEmailRedirectTo() {
  const requestHeaders = await headers();
  const requestOrigin = requestHeaders.get("origin");
  const requestHost = requestHeaders.get("host")?.toLowerCase();

  if (requestOrigin && requestHost) {
    const origin = configuredOrigin(requestOrigin);
    if (origin && new URL(origin).host.toLowerCase() === requestHost) {
      const hostname = new URL(origin).hostname.toLowerCase();
      const isLocalDevelopment = process.env.NODE_ENV !== "production" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
      const allowedOrigins = new Set([
        configuredOrigin(siteUrl),
        configuredOrigin(process.env.NEXT_PUBLIC_SITE_URL),
        configuredOrigin(process.env.VERCEL_URL, true),
        configuredOrigin(process.env.VERCEL_BRANCH_URL, true),
        configuredOrigin(process.env.NEXT_PUBLIC_VERCEL_URL, true),
      ].filter((item): item is string => Boolean(item)));

      if (isLocalDevelopment || allowedOrigins.has(origin)) {
        const callback = new URL("/auth/callback", origin);
        callback.searchParams.set("next", "/dashboard");
        return callback.toString();
      }
    }
  }

  const fallback = new URL("/auth/callback", siteUrl);
  fallback.searchParams.set("next", "/dashboard");
  return fallback.toString();
}

export async function signIn(form: FormData) {
  const supabase = await createClient();
  const email = String(form.get("email") || "");
  const password = String(form.get("password") || "");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect("/dashboard");
}

export async function signUp(form: FormData) {
  const supabase = await createClient();
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!name) redirect("/register?error=Please%20enter%20your%20display%20name");
  if (password.length < 8) redirect("/register?error=Password%20must%20be%20at%20least%208%20characters");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name },
      emailRedirectTo: await getAuthEmailRedirectTo(),
    },
  });
  if (error) redirect(`/register?error=${encodeURIComponent(error.message)}`);

  // With email confirmation disabled, Supabase immediately returns a session.
  if (data.session) redirect("/dashboard");

  redirect("/login?message=Check%20your%20email%20to%20verify%20your%20account.");
}

export async function resendSignupConfirmation(form: FormData) {
  const supabase = await createClient();
  const email = String(form.get("email") || "").trim();

  if (!email) {
    redirect("/register?error=Please%20enter%20your%20email%20address");
  }

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: await getAuthEmailRedirectTo(),
    },
  });

  if (error) {
    redirect(`/register?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/register?message=Confirmation%20email%20sent.%20Check%20your%20inbox.");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function saveArticle(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const title = String(form.get("title") || "").trim();
  const content = String(form.get("content") || "").trim();
  const excerpt = String(form.get("excerpt") || "").trim();
  const coverImageUrl = String(form.get("cover_image_url") || "").trim() || null;
  const category = String(form.get("category_id") || "") || null;
  const status = String(form.get("intent") || "draft") === "submit" ? "pending" : "draft";

  if (title.length < 4 || content.length < 30) {
    redirect("/write?error=Add%20a%20title%20and%20at%20least%2030%20characters%20of%20content");
  }

  const slug = slugify(title) + "-" + Math.random().toString(36).slice(2, 7);
  const { error } = await supabase.from("articles").insert({
    author_id: user.id,
    title,
    slug,
    excerpt,
    content,
    cover_image_url: coverImageUrl,
    category_id: category,
    status,
  });

  if (error) redirect(`/write?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/");
  redirect("/dashboard?message=Article%20saved");
}

/**
 * Editorial review is checked on the server and enforced again by RLS.
 * Only an editor/admin may approve or reject an article that is still pending.
 */
export async function reviewArticle(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (rolesError || !roles?.some((item) => item.role === "admin" || item.role === "editor")) {
    redirect("/dashboard?error=You%20are%20not%20allowed%20to%20review%20articles");
  }

  const articleId = String(form.get("article_id") || "");
  const decision = String(form.get("decision") || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(articleId)) {
    redirect("/admin?error=Invalid%20article");
  }
  if (decision !== "approve" && decision !== "reject") {
    redirect("/admin?error=Invalid%20review%20decision");
  }

  const updates = decision === "approve"
    ? { status: "published" as const, published_at: new Date().toISOString() }
    : { status: "rejected" as const, published_at: null };

  const { data: article, error } = await supabase
    .from("articles")
    .update(updates)
    .eq("id", articleId)
    .eq("status", "pending")
    .select("slug")
    .maybeSingle();

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  if (!article) redirect("/admin?error=This%20submission%20was%20already%20reviewed");

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  if (decision === "approve") revalidatePath(`/blog/${article.slug}`);

  redirect(decision === "approve"
    ? "/admin?message=Article%20published%20successfully"
    : "/admin?message=Article%20returned%20to%20the%20contributor");
}

export async function addComment(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const articleId = String(form.get("article_id") || "");
  const body = String(form.get("body") || "").trim();
  if (body.length < 1 || body.length > 5000) {
    redirect("/blog?error=Comment%20must%20be%20between%201%20and%205000%20characters");
  }

  const { data: article } = await supabase
    .from("articles")
    .select("slug")
    .eq("id", articleId)
    .eq("status", "published")
    .maybeSingle();

  if (!article) redirect("/blog?error=Article%20not%20found");

  const { error } = await supabase
    .from("comments")
    .insert({ article_id: articleId, user_id: user.id, body });

  if (error) {
    redirect(`/blog/${encodeURIComponent(article.slug)}?comment=error#comments`);
  }

  revalidatePath(`/blog/${article.slug}`);
  redirect(`/blog/${encodeURIComponent(article.slug)}?comment=submitted#comments`);
}

export async function subscribe(form: FormData) {
  const supabase = await createClient();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const valid = z.string().email().safeParse(email);
  if (!valid.success) redirect("/?newsletter=invalid");

  // The database intentionally has no public UPDATE policy for subscribers.
  // Treat an already-registered email as success instead of using upsert,
  // which would attempt an UPDATE and be rejected by Row Level Security.
  const { error } = await supabase.from("newsletter_subscribers").insert({ email });
  if (error && error.code !== "23505") redirect("/?newsletter=error");
  redirect("/?newsletter=success");
}
