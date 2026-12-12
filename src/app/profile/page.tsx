import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileForm from "./profile-form";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username, bio, website, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main id="main" className="mx-auto min-h-[65vh] w-full max-w-3xl px-5 py-14 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">
        Account settings
      </p>
      <h1 className="mt-3 font-display text-5xl">My Profile</h1>
      <p className="mt-3 text-sm text-ink-muted">
        Manage your public writer information and profile picture.
      </p>
      <ProfileForm
        userId={user.id}
        initialProfile={{
          display_name: profile?.display_name ?? "",
          username: profile?.username ?? "",
          bio: profile?.bio ?? "",
          website: profile?.website ?? "",
          avatar_url: profile?.avatar_url ?? "",
        }}
      />
    </main>
  );
}
