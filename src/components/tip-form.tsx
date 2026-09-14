"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CATEGORIES, type Category } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI, capitalize } from "@/lib/utils";
import { MediaUpload, type UploadedMedia } from "./media-upload";
import { useToast } from "./toast";

interface TipFormProps {
  onSubmitted: () => void;
}

export function TipForm({ onSubmitted }: TipFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<Category>("general");
  const [location, setLocation] = useState("");
  const [media, setMedia] = useState<UploadedMedia | null>(null);
  // Display name, remembered so a returning senior keeps building reputation
  // against the same profile instead of starting over each visit.
  const [authorName, setAuthorName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const accent = CATEGORY_COLOR[category];

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setAuthorName(localStorage.getItem("mfg:author-name") ?? "");
      } catch {
        /* storage blocked - they'll post as Anonymous senior */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  /** Same per-browser key the voting rail uses. */
  function getAuthorKey(): string {
    try {
      let key = localStorage.getItem("mfg:voter-key");
      if (!key) {
        key = crypto.randomUUID();
        localStorage.setItem("mfg:voter-key", key);
      }
      return key;
    } catch {
      return crypto.randomUUID();
    }
  }
  const toast = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          category,
          location: location.trim() || undefined,
          media_url: media?.url,
          media_type: media?.type,
          author_key: getAuthorKey(),
          author_name: authorName.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }

      setTitle("");
      setContent("");
      setLocation("");
      setMedia(null);
      try {
        if (authorName.trim()) {
          localStorage.setItem("mfg:author-name", authorName.trim());
        }
      } catch {
        /* not fatal */
      }
      // Surface what the AI actually decided instead of a generic "submitted".
      const flagged =
        data.moderation?.duplicate || data.moderation?.conflict;
      toast({
        tone: flagged ? "warn" : "success",
        title: flagged ? "Submitted — and flagged" : "Tip submitted",
        detail: data.moderation
          ? flagged
            ? "The AI thinks this overlaps an existing tip. A moderator will decide."
            : "No duplicates found. Waiting on moderator review."
          : "Pending review (AI check unavailable).",
      });
      setSuccess(null);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel hud relative overflow-hidden p-5">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-px transition-colors duration-500"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />

      <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-purple-light">
        + Submit a tip
      </h2>
      <p className="mb-4 mt-1 font-mono text-[10px] text-muted">
        {"// screened by AI, reviewed by a human"}
      </p>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="tip-author"
            className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted"
          >
            Your name <span className="text-muted/60">(optional)</span>
          </label>
          <input
            id="tip-author"
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="e.g. Ananya, 3rd yr CSE"
            maxLength={40}
            className="w-full"
          />
          <p className="mt-1 font-mono text-[9px] leading-relaxed text-muted/80">
            {"// approved tips build your reputation - leave blank to stay anonymous"}
          </p>
        </div>

        <div>
          <label
            htmlFor="tip-title"
            className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted"
          >
            Title
          </label>
          <input
            id="tip-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Best late-night food near campus"
            required
            maxLength={120}
            className="w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="tip-content"
              className="font-mono text-[10px] uppercase tracking-wider text-muted"
            >
              Content
            </label>
            <span
              className={`font-mono text-[10px] tabular-nums ${
                content.length > 4500 ? "text-red-light" : "text-muted/70"
              }`}
            >
              {content.length}/5000
            </span>
          </div>
          <textarea
            id="tip-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your insider knowledge… go into detail — which block, what time, how much it costs, what to avoid. Line breaks are kept."
            required
            rows={7}
            maxLength={5000}
            className="w-full resize-y"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted">
            Category
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              const tone = CATEGORY_COLOR[cat];

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={
                    active
                      ? {
                          background: `${tone}1f`,
                          color: tone,
                          borderColor: `${tone}66`,
                          boxShadow: `0 0 16px -6px ${tone}`,
                        }
                      : undefined
                  }
                  className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[10px] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                    active
                      ? "font-bold"
                      : "border-border bg-surface/60 text-muted hover:text-foreground"
                  }`}
                >
                  {CATEGORY_EMOJI[cat]} {capitalize(cat)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="tip-location"
            className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted"
          >
            Location <span className="text-muted/60">(optional)</span>
          </label>
          <input
            id="tip-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Near Gate 2"
            className="w-full"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted">
            Attachment <span className="text-muted/60">(optional)</span>
          </label>
          <MediaUpload value={media} onChange={setMedia} />
        </div>

        {error && (
          <div className="animate-scale-in rounded-md border border-red-dark/70 bg-red-dim/50 px-3 py-2 font-mono text-[11px] text-red-light">
            ✕ {error}
          </div>
        )}
        {success && (
          <div className="animate-scale-in rounded-md border border-green/40 bg-green-dim/60 px-3 py-2 font-mono text-[11px] text-green">
            ✓ {success}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="chamfer spectrum-bg w-full cursor-pointer px-4 py-2.5 text-sm font-bold text-black transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Checking for duplicates…" : "Submit tip →"}
        </button>
      </div>
    </form>
  );
}
