"use client";

import { useState, type FormEvent } from "react";
import { CATEGORIES, type Category } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI, capitalize, tint } from "@/lib/utils";
import { MediaUpload, type UploadedMedia } from "./media-upload";
import { useToast } from "./toast";

interface TipFormProps {
  onSubmitted: () => void;
}

const MAX_CONTENT = 5000;

function Label({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-xs font-medium text-secondary">
        {children}
      </label>
      {hint}
    </div>
  );
}

export function TipForm({ onSubmitted }: TipFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<Category>("general");
  const [location, setLocation] = useState("");
  const [media, setMedia] = useState<UploadedMedia | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accent = CATEGORY_COLOR[category];
  const toast = useToast();
  const ready = title.trim().length > 0 && content.trim().length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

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
      // Surface what the AI actually decided instead of a generic "submitted".
      const flagged = data.moderation?.duplicate || data.moderation?.conflict;
      toast({
        tone: flagged ? "warn" : "success",
        title: flagged ? "Submitted — and flagged" : "Tip submitted",
        detail: data.moderation
          ? flagged
            ? "The AI thinks this overlaps an existing tip. A moderator will decide."
            : "No duplicates found. Waiting on moderator review."
          : "Pending review (AI check unavailable).",
      });
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel relative overflow-hidden p-5">
      {/* The top edge and corner glow follow the chosen category. */}
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-px transition-[background] duration-500"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-25 blur-3xl transition-[background] duration-500"
        style={{ background: accent }}
      />

      <div className="relative">
        <p className="eyebrow" style={{ color: accent }}>
          Share what you know
        </p>
        <h2 className="mt-1 text-lg font-bold">Post a tip</h2>
        <p className="mt-0.5 text-xs text-muted">Screened by AI, reviewed by a human.</p>
      </div>

      <div className="relative mt-5 space-y-4">
        <div>
          <Label htmlFor="tip-title">Title</Label>
          <input
            id="tip-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Best late-night food near campus"
            required
            maxLength={120}
            className="w-full"
          />
        </div>

        <div>
          <Label
            htmlFor="tip-content"
            hint={
              <span
                className={`text-2xs tabular-nums ${
                  content.length > MAX_CONTENT * 0.9 ? "text-red-light" : "text-muted/70"
                }`}
              >
                {content.length}/{MAX_CONTENT}
              </span>
            }
          >
            The tip
          </Label>
          <textarea
            id="tip-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Which block, what time, how much it costs, what to avoid…"
            required
            rows={5}
            maxLength={MAX_CONTENT}
            className="w-full resize-y leading-relaxed"
          />
        </div>

        <div>
          <Label>Category</Label>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              const tone = CATEGORY_COLOR[cat];

              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCategory(cat)}
                  style={
                    active
                      ? {
                          background: `${tint(tone, 13)}`,
                          color: tone,
                          boxShadow: `inset 0 0 0 1px ${tint(tone, 50)}, 0 0 16px -6px ${tone}`,
                        }
                      : undefined
                  }
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-xs transition-all duration-200 active:scale-95 ${
                    active
                      ? "font-semibold"
                      : "border border-border bg-surface/60 text-secondary hover:border-border-bright hover:text-foreground"
                  }`}
                >
                  {CATEGORY_EMOJI[cat]} {capitalize(cat)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <Label htmlFor="tip-location" hint={<span className="text-2xs text-muted/70">Optional</span>}>
            Location
          </Label>
          <input
            id="tip-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Near Gate 2"
            className="w-full"
          />
        </div>

        <div>
          <Label hint={<span className="text-2xs text-muted/70">Optional</span>}>
            Photo or video
          </Label>
          <MediaUpload value={media} onChange={setMedia} />
        </div>

        {error && (
          <div className="animate-scale-in rounded-xl border border-red/40 bg-red/10 px-3 py-2 text-[13px] text-red-light">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !ready}
          className="btn btn-primary btn-lg w-full"
        >
          {submitting ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/30 border-t-black" />
              Checking for duplicates…
            </>
          ) : (
            "Submit for review →"
          )}
        </button>
      </div>
    </form>
  );
}
