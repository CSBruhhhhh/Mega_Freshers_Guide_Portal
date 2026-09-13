"use client";

import { useState, type FormEvent } from "react";
import { CATEGORIES, type Category } from "@/types/database";
import { CATEGORY_EMOJI, capitalize } from "@/lib/utils";

interface TipFormProps {
  onSubmitted: () => void;
}

export function TipForm({ onSubmitted }: TipFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<Category>("general");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          category,
          location: location.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }

      // Success — clear form and notify parent
      setTitle("");
      setContent("");
      setCategory("general");
      setLocation("");
      setSuccess(true);
      onSubmitted();

      // Clear success message after 3s
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-card p-5"
    >
      <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-amber">
        + Submit a Tip
      </h2>

      <div className="space-y-3">
        {/* Title */}
        <div>
          <label htmlFor="tip-title" className="mb-1 block font-mono text-[11px] text-muted">
            TITLE
          </label>
          <input
            id="tip-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Best late-night food near campus"
            required
            className="w-full"
          />
        </div>

        {/* Content */}
        <div>
          <label htmlFor="tip-content" className="mb-1 block font-mono text-[11px] text-muted">
            CONTENT
          </label>
          <textarea
            id="tip-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your insider knowledge..."
            required
            rows={4}
            className="w-full resize-y"
          />
        </div>

        {/* Category + Location row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="tip-category" className="mb-1 block font-mono text-[11px] text-muted">
              CATEGORY
            </label>
            <select
              id="tip-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_EMOJI[cat]} {capitalize(cat)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tip-location" className="mb-1 block font-mono text-[11px] text-muted">
              LOCATION <span className="text-muted/60">(optional)</span>
            </label>
            <input
              id="tip-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Near Gate 2"
            />
          </div>
        </div>

        {/* Error / Success messages */}
        {error && (
          <div className="rounded border border-red-900 bg-red-950/50 px-3 py-2 font-mono text-xs text-red-400">
            ✕ {error}
          </div>
        )}
        {success && (
          <div className="rounded border border-green-900 bg-green-950/50 px-3 py-2 font-mono text-xs text-green-400">
            ✓ Tip submitted — it&apos;ll be reviewed before going live
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full cursor-pointer rounded-md bg-amber px-4 py-2.5 text-sm font-bold text-black transition-colors hover:bg-amber-light disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Tip"}
        </button>
      </div>
    </form>
  );
}
