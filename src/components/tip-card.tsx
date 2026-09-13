"use client";

import type { Tip } from "@/types/database";
import {
  CATEGORY_EMOJI,
  STATUS_STYLES,
  relativeTime,
  capitalize,
} from "@/lib/utils";

interface TipCardProps {
  tip: Tip;
}

export function TipCard({ tip }: TipCardProps) {
  return (
    <article className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-muted hover:bg-card-hover">
      {/* Title row */}
      <div className="mb-2 flex items-start gap-2">
        <span className="text-lg leading-none" aria-hidden="true">
          {CATEGORY_EMOJI[tip.category]}
        </span>
        <h3 className="text-sm font-semibold leading-tight text-foreground">
          {tip.title}
        </h3>
      </div>

      {/* Metadata row — monospace */}
      <div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
        {/* Category badge */}
        <span className="rounded border border-amber-dim bg-amber-dim/30 px-1.5 py-0.5 text-amber-light">
          {capitalize(tip.category)}
        </span>

        {/* Status badge */}
        <span
          className={`rounded px-1.5 py-0.5 ${STATUS_STYLES[tip.status]}`}
        >
          {tip.status}
        </span>

        {/* Location */}
        {tip.location && (
          <span className="text-muted">
            📍 {tip.location}
          </span>
        )}

        {/* Timestamp */}
        <span className="ml-auto text-muted">
          {relativeTime(tip.created_at)}
        </span>
      </div>

      {/* Content */}
      <p className="text-sm leading-relaxed text-secondary">
        {tip.content}
      </p>
    </article>
  );
}
