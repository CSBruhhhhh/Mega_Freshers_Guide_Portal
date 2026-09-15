"use client";

import { useRef, useState, type DragEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import type { MediaType } from "@/types/database";

export type UploadedMedia = { url: string; type: MediaType };

interface MediaUploadProps {
  value: UploadedMedia | null;
  onChange: (media: UploadedMedia | null) => void;
}

const MAX_IMAGE_MB = 5;
const MAX_VIDEO_MB = 25;
const BUCKET = "tip-media";

export function MediaUpload({ value, onChange }: MediaUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setError("Only images and videos can be attached.");
      return;
    }

    const limitMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    if (file.size > limitMb * 1024 * 1024) {
      setError(`That file is over the ${limitMb}MB limit.`);
      return;
    }

    setUploading(true);
    try {
      const supabase = getSupabase();
      // Random prefix keeps same-named uploads from clobbering each other.
      const ext = file.name.split(".").pop() ?? "bin";
      const path = `${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw new Error(uploadError.message);

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      onChange({ url: data.publicUrl, type: isVideo ? "video" : "image" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      setError(
        message.toLowerCase().includes("bucket")
          ? "Storage bucket missing — run supabase/002_media.sql first."
          : message,
      );
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  }

  if (value) {
    return (
      <div className="animate-scale-in relative overflow-hidden rounded-lg border border-border">
        {value.type === "video" ? (
          <video src={value.url} muted playsInline className="h-32 w-full bg-black object-cover" />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={value.url} alt="" className="h-32 w-full bg-black object-cover" />
        )}

        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remove attachment"
          className="btn btn-sm absolute right-2 top-2 border-red/50 bg-black/80 text-red-light backdrop-blur hover:bg-red/20"
        >
          ✕ Remove
        </button>

        <span className="chip absolute bottom-2 left-2 bg-black/80 text-secondary backdrop-blur">
          {value.type === "video" ? "🎬 video" : "📷 photo"} attached
        </span>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        disabled={uploading}
        className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed px-3.5 py-3 text-left transition-all duration-200 ${
          dragging
            ? "border-purple bg-purple/10"
            : "border-border bg-surface/40 hover:border-border-bright hover:bg-surface/70"
        } ${uploading ? "opacity-60" : ""}`}
      >
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base transition-transform duration-200 group-hover:scale-110 ${
            dragging ? "bg-purple/20" : "bg-surface-3"
          }`}
        >
          {uploading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-purple/30 border-t-purple" />
          ) : dragging ? (
            "📥"
          ) : (
            "🖼"
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] font-medium text-secondary group-hover:text-foreground">
            {uploading ? "Uploading…" : dragging ? "Drop it" : "Add a photo or video"}
          </span>
          <span className="block text-2xs text-muted">
            Drag &amp; drop · images {MAX_IMAGE_MB}MB · video {MAX_VIDEO_MB}MB
          </span>
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
          e.target.value = "";
        }}
      />

      {error && (
        <p className="mt-1.5 text-xs text-red-light">✕ {error}</p>
      )}
    </div>
  );
}
