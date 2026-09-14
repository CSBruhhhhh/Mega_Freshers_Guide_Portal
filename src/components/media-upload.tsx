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
          className="absolute right-2 top-2 cursor-pointer rounded-md border border-red/50 bg-black/80 px-2 py-1 font-mono text-[10px] text-red-light backdrop-blur transition-colors hover:bg-red/20"
        >
          ✕ Remove
        </button>

        <span className="absolute bottom-2 left-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-secondary backdrop-blur">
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
        className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-3 py-5 transition-all duration-200 ${
          dragging
            ? "border-purple bg-purple/10"
            : "border-border bg-surface/40 hover:border-border-bright hover:bg-surface/70"
        } ${uploading ? "opacity-60" : ""}`}
      >
        {uploading ? (
          <>
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-purple"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
            <span className="font-mono text-[10px] text-muted">Uploading…</span>
          </>
        ) : (
          <>
            <span className="text-lg">{dragging ? "📥" : "🖼"}</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-secondary">
              {dragging ? "Drop it" : "Add photo or video"}
            </span>
            <span className="font-mono text-[9px] text-muted">
              drag &amp; drop · images {MAX_IMAGE_MB}MB · video {MAX_VIDEO_MB}MB
            </span>
          </>
        )}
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
        <p className="mt-1.5 font-mono text-[10px] text-red-light">✕ {error}</p>
      )}
    </div>
  );
}
