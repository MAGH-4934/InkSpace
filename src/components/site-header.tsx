import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let role = "guest";
  let displayName = "Writer";

  if (user) {
    const [{ data: roleRows }, { data: profile }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle()
    ]);

    const assignedRoles = new Set((roleRows ?? []).map((row) => row.role));
    role = assignedRoles.has("admin")
      ? "admin"
      : assignedRoles.has("editor")
        ? "editor"
        : "contributor";
    displayName = profile?.display_name || user.email?.split("@")[0] || "Writer";
  }

  return (
    <>
      <WorkspaceSidebar
        role={role}
        displayName={displayName}
        isLoggedIn={!!user}
      />

      <header className="relative z-30 border-b border-rule bg-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="ml-12 whitespace-nowrap font-display text-3xl font-semibold tracking-tight md:ml-0"
          >
            Ink<span className="italic text-accent">Space</span>
          </Link>

          <Link
            aria-label="Search"
            href="/search"
            className="rounded-full border border-rule p-2.5"
          >
            <Search className="size-4" />
          </Link>
        </div>
      </header>
    </>
  );
}
