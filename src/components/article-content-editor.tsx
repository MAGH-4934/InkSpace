"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { userId: string };

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export default function ArticleContentEditor({ userId }: Props) {
  const [content, setContent] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [uploading, setUploading] = useState<"cover" | "inline" | null>(null);
  const [error, setError] = useState("");
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const supabase = createClient();

  async function uploadImage(file: File, kind: "cover" | "inline") {
    setError("");
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP, or AVIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Images must be 5 MB or smaller.");
      return;
    }

    setUploading(kind);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("article-images")
        .upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("article-images").getPublicUrl(path);
      if (kind === "cover") {
        setCoverUrl(data.publicUrl);
      } else {
        const markdown = `![${file.name.replace(/[\[\]]/g, "")}](${data.publicUrl})`;
        const field = contentRef.current;
        const start = field?.selectionStart ?? content.length;
        const end = field?.selectionEnd ?? content.length;
        const next = `${content.slice(0, start)}${start > 0 && content[start - 1] !== "\n" ? "\n\n" : ""}${markdown}\n\n${content.slice(end)}`;
        setContent(next);
        requestAnimationFrame(() => {
          if (!field) return;
          const cursor = start + markdown.length + 2;
          field.focus();
          field.setSelectionRange(cursor, cursor);
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Image upload failed. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="space-y-5">
      <input type="hidden" name="cover_image_url" value={coverUrl} />
      <section className="rounded-2xl border border-rule bg-paper-raised p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Cover image</p>
            <p className="mt-1 text-xs text-ink-muted">Displayed at the top of your published story.</p>
          </div>
          <label className="cursor-pointer rounded-full border border-rule px-4 py-2 text-sm font-semibold">
            {uploading === "cover" ? "Uploading…" : coverUrl ? "Change cover" : "Upload cover"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              disabled={uploading !== null}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadImage(file, "cover");
                event.currentTarget.value = "";
              }}
            />
          </label>
        </div>
        {coverUrl && <img src={coverUrl} alt="Selected article cover" className="mt-4 max-h-64 w-full rounded-xl object-cover" />}
      </section>

      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="article-content" className="text-sm font-medium">Article content</label>
          <label className="cursor-pointer rounded-full border border-rule px-4 py-2 text-sm font-semibold">
            {uploading === "inline" ? "Uploading…" : "＋ Insert picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              disabled={uploading !== null}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadImage(file, "inline");
                event.currentTarget.value = "";
              }}
            />
          </label>
        </div>
        <p className="mb-3 text-xs text-ink-muted">Place your cursor where the picture should appear, then choose Insert picture. Images are uploaded to your InkSpace media storage.</p>
        <textarea
          ref={contentRef}
          id="article-content"
          name="content"
          required
          minLength={30}
          rows={16}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Start writing… Separate paragraphs with a blank line."
          className="w-full rounded-xl border border-rule bg-paper-raised p-4 font-serif text-lg leading-relaxed"
        />
      </section>
      {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      <p className="text-xs text-ink-faint">JPG, PNG, WebP or AVIF · Maximum 5 MB per image.</p>
    </div>
  );
}
