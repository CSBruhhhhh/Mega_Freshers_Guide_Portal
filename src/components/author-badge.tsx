"use client";

import type { TipAuthor } from "@/types/database";
import { tierFor } from "@/lib/reputation";

interface AuthorBadgeProps {
  author?: TipAuthor | null;
  /** "inline" for cards, "full" for the modal. */
  variant?: "inline" | "full";
}

export function AuthorBadge({ author, variant = "inline" }: AuthorBadgeProps) {
  if (!author) {
    return (
      <span className="text-muted" title="Posted before authorship was tracked">
        anonymous
      </span>
    );
  }

  const tier = tierFor(author.approved_count);

  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-1">
        <span className="text-secondary">{author.name}</span>
        {/* Only badge people who've actually earned it — showing "New here"
            on every post would be noise, and mildly discouraging. */}
        {tier.id !== "new" && (
          <span
            title={`${tier.label} — ${tier.blurb} ${author.karma} karma.`}
            className="rounded px-1 py-px text-[9px] font-bold uppercase tracking-wider"
            style={{ color: tier.color, background: `${tier.color}1f` }}
          >
            {tier.label}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-2/50 px-3 py-2">
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-xs font-bold"
        style={{ background: `${tier.color}22`, color: tier.color }}
        aria-hidden
      >
        {author.name.slice(0, 2).toUpperCase()}
      </span>

      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold leading-tight">
          {author.name}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-muted">
          <span style={{ color: tier.color }}>{tier.label}</span>
          {" · "}
          {author.approved_count} approved
          {" · "}
          {author.karma} karma
        </p>
      </div>
    </div>
  );
}
