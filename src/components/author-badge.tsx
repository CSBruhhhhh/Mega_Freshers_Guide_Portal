"use client";

import type { TipAuthor } from "@/types/database";
import { tierFor } from "@/lib/reputation";
import { tint } from "@/lib/utils";

interface AuthorBadgeProps {
  author?: TipAuthor | null;
  /** "inline" for cards, "full" for the modal. */
  variant?: "inline" | "full";
}

function Initials({ name, color, size }: { name: string; color: string; size: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold ${
        size === "sm" ? "h-5 w-5 text-[9px]" : "h-9 w-9 text-xs"
      }`}
      style={{
        background: `linear-gradient(135deg, ${tint(color, 25)}, ${tint(color, 8)})`,
        color,
        boxShadow: `inset 0 0 0 1px ${tint(color, 25)}`,
      }}
    >
      {name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}

export function AuthorBadge({ author, variant = "inline" }: AuthorBadgeProps) {
  if (!author) {
    return (
      <span className="text-muted" title="Posted before authorship was tracked">
        Anonymous
      </span>
    );
  }

  const tier = tierFor(author.approved_count);

  if (variant === "inline") {
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <Initials name={author.name} color={tier.color} size="sm" />
        <span className="truncate font-medium text-secondary">{author.name}</span>
        {/* Only badge people who've actually earned it — showing "New here"
            on every post would be noise, and mildly discouraging. */}
        {tier.id !== "new" && (
          <span
            title={`${tier.label} — ${tier.blurb} ${author.karma} karma.`}
            className="chip shrink-0"
            style={{ color: tier.color, background: `${tint(tier.color, 11)}` }}
          >
            {tier.label}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-3.5 py-2.5">
      <Initials name={author.name} color={tier.color} size="md" />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight">{author.name}</p>
        <p className="mt-0.5 text-xs text-muted">
          {author.approved_count} approved · {author.karma} karma
        </p>
      </div>

      <span
        className="chip shrink-0"
        style={{ color: tier.color, background: `${tint(tier.color, 11)}` }}
        title={tier.blurb}
      >
        {tier.label}
      </span>
    </div>
  );
}
