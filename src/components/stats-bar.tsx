"use client";

import type { Category, Tip } from "@/types/database";
import { CATEGORIES } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI } from "@/lib/utils";

interface StatsBarProps {
  tips: Tip[];
  counts: Record<Category, number>;
}

const STAT_TONE = {
  purple: { fg: "var(--purple-light)", bg: "rgba(168,85,247,0.12)", br: "rgba(168,85,247,0.3)" },
  blue: { fg: "var(--blue-light)", bg: "rgba(59,130,246,0.12)", br: "rgba(59,130,246,0.3)" },
  green: { fg: "var(--green)", bg: "rgba(34,197,94,0.1)", br: "rgba(34,197,94,0.28)" },
  red: { fg: "var(--red-light)", bg: "rgba(239,68,68,0.1)", br: "rgba(239,68,68,0.28)" },
} as const;

function Stat({
  label,
  value,
  tone,
  delay,
}: {
  label: string;
  value: number;
  tone: keyof typeof STAT_TONE;
  delay: number;
}) {
  const { fg, bg, br } = STAT_TONE[tone];

  return (
    <div
      className="animate-count-in panel flex-1 px-3 py-2.5 transition-transform duration-300 hover:-translate-y-0.5"
      style={{ animationDelay: `${delay}ms`, background: bg, borderColor: br }}
    >
      <p
        className="font-mono text-xl font-bold leading-none tabular-nums"
        style={{ color: fg }}
      >
        {value}
      </p>
      <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-muted">
        {label}
      </p>
    </div>
  );
}

export function StatsBar({ tips, counts }: StatsBarProps) {
  const approved = tips.filter((t) => t.status === "approved").length;
  const pending = tips.filter((t) => t.status === "pending").length;
  const covered = CATEGORIES.filter((c) => counts[c] > 0).length;
  const total = tips.length;

  return (
    <div className="flex flex-col gap-2.5">
      {/* 2x2 on phones so the labels don't wrap, single row from sm up */}
      <div className="grid grid-cols-2 gap-2.5 sm:flex">
        <Stat label="Total tips" value={total} tone="purple" delay={0} />
        <Stat label="Verified" value={approved} tone="green" delay={60} />
        <Stat label="In review" value={pending} tone="blue" delay={120} />
        <Stat label="Categories" value={covered} tone="red" delay={180} />
      </div>

      {/* Distribution bar — proportional share of tips per category */}
      {total > 0 && (
        <div className="animate-count-in" style={{ animationDelay: "240ms" }}>
          <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-surface">
            {CATEGORIES.filter((c) => counts[c] > 0).map((c) => (
              <div
                key={c}
                className="animate-grow-bar h-full rounded-full transition-all duration-500 hover:brightness-125"
                style={{
                  width: `${(counts[c] / total) * 100}%`,
                  background: CATEGORY_COLOR[c],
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
