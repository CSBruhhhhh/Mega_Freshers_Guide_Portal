"use client";

import type { Category, Tip } from "@/types/database";
import { CATEGORIES } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI } from "@/lib/utils";

interface StatsBarProps {
  tips: Tip[];
  counts: Record<Category, number>;
}

/**
 * Colour lives in the NUMBER, not the tile. The earlier version filled each
 * tile with a 12% tint plus a rainbow distribution bar, which put four
 * competing colours above the content before a single tip appeared. The
 * number is the information; the tile is just a frame for it.
 */
const STAT_COLOR = {
  purple: "var(--purple-light)",
  green: "var(--green)",
  blue: "var(--blue-light)",
  red: "var(--red-light)",
} as const;

function Stat({
  label,
  value,
  tone,
  delay,
}: {
  label: string;
  value: number;
  tone: keyof typeof STAT_COLOR;
  delay: number;
}) {
  return (
    <div
      className="animate-count-in flex-1 rounded-xl border border-border/60 bg-surface/30 px-4 py-3 transition-colors duration-300 hover:border-border-bright"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p
        className="text-2xl font-bold leading-none tabular-nums tracking-tight"
        style={{ color: STAT_COLOR[tone] }}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[11px] font-medium text-muted">{label}</p>
    </div>
  );
}

export function StatsBar({ tips, counts }: StatsBarProps) {
  const approved = tips.filter((t) => t.status === "approved").length;
  const pending = tips.filter((t) => t.status === "pending").length;
  const covered = CATEGORIES.filter((c) => counts[c] > 0).length;
  const total = tips.length;

  return (
    <div className="flex flex-col gap-3">
      {/* 2x2 on phones so labels don't wrap, one row from sm up */}
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <Stat label="Tips" value={total} tone="purple" delay={0} />
        <Stat label="Verified" value={approved} tone="green" delay={60} />
        <Stat label="In review" value={pending} tone="blue" delay={120} />
        <Stat label="Categories" value={covered} tone="red" delay={180} />
      </div>

      {/* Thin distribution bar — share of tips per category */}
      {total > 0 && (
        <div className="animate-count-in" style={{ animationDelay: "240ms" }}>
          <div className="flex h-1 w-full gap-px overflow-hidden rounded-full bg-surface">
            {CATEGORIES.filter((c) => counts[c] > 0).map((c) => (
              <div
                key={c}
                className="animate-grow-bar h-full transition-all duration-500 hover:brightness-125"
                style={{
                  width: `${(counts[c] / total) * 100}%`,
                  background: CATEGORY_COLOR[c],
                  opacity: 0.85,
                }}
                title={`${CATEGORY_EMOJI[c]} ${c}: ${counts[c]} of ${total}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
