"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  display_name: string;
  username: string;
  bio: string;
  website: string;
  avatar_url: string;
};

export default function ProfileForm({
  userId,
  initialProfile,
}: {
  userId: string;
  initialProfile: Profile;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField(field: keyof Profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user || user.id !== userId) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!profile.display_name.trim()) {
        throw new Error("Please enter your display name.");
      }

      let avatarUrl = profile.avatar_url;

      if (photo) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type)) {
          throw new Error("Use a JPG, PNG, or WebP image.");
        }

        if (photo.size > 2 * 1024 * 1024) {
          throw new Error("Your profile picture must be 2 MB or smaller.");
        }

        const extension = photo.type === "image/png" ? "png" :
          photo.type === "image/webp" ? "webp" : "jpg";

        const path = `${userId}/avatar-${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, photo, { contentType: photo.type });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        avatarUrl = data.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: profile.display_name.trim(),
          username: profile.username.trim() || null,
          bio: profile.bio.trim() || null,
          website: profile.website.trim() || null,
          avatar_url: avatarUrl || null,
        })
        .eq("id", userId);

      if (updateError) throw updateError;

      setProfile((current) => ({ ...current, avatar_url: avatarUrl }));
      setPhoto(null);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-2xl border border-rule p-6 sm:p-8">
      <div>
        <label className="block text-sm font-semibold">Profile picture</label>
        <div className="mt-3 flex flex-wrap items-center gap-5">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="Your profile" className="size-20 rounded-full border border-rule object-cover" />
          ) : (
            <div className="flex size-20 items-center justify-center rounded-full bg-paper-raised text-2xl font-semibold">
              {profile.display_name.charAt(0).toUpperCase() || "?"}
            </div>
          )}
          <div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
              className="block max-w-full text-sm"
            />
            <p className="mt-2 text-xs text-ink-muted">JPG, PNG or WebP. Maximum 2 MB.</p>
            {photo && <p className="mt-1 text-xs text-ink-muted">{photo.name}</p>}
          </div>
        </div>
      </div>

      <label className="block text-sm font-medium">
        Display name
        <input
          required
          maxLength={80}
          value={profile.display_name}
          onChange={(e) => updateField("display_name", e.target.value)}
          className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
        />
      </label>

      <label className="block text-sm font-medium">
        Username
        <input
          maxLength={30}
          value={profile.username}
          onChange={(e) => updateField("username", e.target.value)}
          placeholder="e.g. danielwrites"
          className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
        />
      </label>

      <label className="block text-sm font-medium">
        Biography
        <textarea
          rows={5}
          maxLength={500}
          value={profile.bio}
          onChange={(e) => updateField("bio", e.target.value)}
          placeholder="Tell readers a little about yourself..."
          className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
        />
      </label>

      <label className="block text-sm font-medium">
        Website
        <input
          type="url"
          maxLength={200}
          value={profile.website}
          onChange={(e) => updateField("website", e.target.value)}
          placeholder="https://example.com"
          className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
        />
      </label>

      {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-green-100 p-3 text-sm text-green-800">{message}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-accent px-7 py-3 text-sm font-semibold text-accent-ink disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
