"use client";

import { motion } from "framer-motion";
import { CATEGORIES, type Category } from "@/types/database";
import { CATEGORY_COLOR, CATEGORY_EMOJI, capitalize } from "@/lib/utils";

interface CategoryFilterProps {
  activeCategory: Category | null;
  onCategoryChange: (category: Category | null) => void;
  counts: Record<Category, number>;
  total: number;
}

export function CategoryFilter({
  activeCategory,
  onCategoryChange,
  counts,
  total,
}: CategoryFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* "All" button */}
      <button
        onClick={() => onCategoryChange(null)}
        className="group relative cursor-pointer overflow-hidden rounded-lg px-3 py-1.5 font-mono text-xs transition-colors duration-200"
      >
        {activeCategory === null && (
          <motion.div
            layoutId="activeFilterPill"
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className="absolute inset-0 rounded-lg border border-purple/60 bg-purple/15 shadow-[0_0_20px_-3px_rgba(177,74,255,0.35)]"
          />
        )}
        {activeCategory !== null && (
          <div className="absolute inset-0 rounded-lg border border-border bg-surface/60 group-hover:border-border-bright" />
        )}

        <span
          className={`relative z-10 flex items-center gap-1.5 ${
            activeCategory === null ? "text-purple-light font-bold" : "text-muted group-hover:text-foreground"
          }`}
        >
          ✦ All
          <span
            className={`rounded px-1 text-[10px] tabular-nums transition-colors ${
              activeCategory === null
                ? "bg-purple/25 text-purple-light"
                : "bg-surface-3 text-muted group-hover:text-secondary"
            }`}
          >
            {total}
          </span>
        </span>
      </button>

      {/* Category Pills */}
      {CATEGORIES.map((cat) => {
        const active = activeCategory === cat;
        const accent = CATEGORY_COLOR[cat];
        const count = counts[cat] ?? 0;

        return (
          <button
            key={cat}
            onClick={() => onCategoryChange(active ? null : cat)}
            className={`group relative cursor-pointer overflow-hidden rounded-lg px-3 py-1.5 font-mono text-xs transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 ${
              count === 0 ? "opacity-45" : ""
            }`}
            title={count === 0 ? `No ${cat} tips yet` : `${count} ${cat} tip(s)`}
          >
            {active && (
              <motion.div
                layoutId="activeFilterPill"
                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                className="absolute inset-0 rounded-lg border shadow-[0_0_22px_-4px_var(--glow)]"
                style={
                  {
                    borderColor: `${accent}80`,
                    background: `${accent}22`,
                    "--glow": `${accent}66`,
                  } as React.CSSProperties
                }
              />
            )}
            {!active && (
              <div className="absolute inset-0 rounded-lg border border-border bg-surface/60 group-hover:border-border-bright" />
            )}

            <span
              className="relative z-10 flex items-center gap-1.5"
              style={active ? { color: accent, fontWeight: "bold" } : undefined}
            >
              <span className="transition-transform duration-200 group-hover:scale-125">
                {CATEGORY_EMOJI[cat]}
              </span>
              <span className={active ? "" : "text-muted group-hover:text-foreground"}>
                {capitalize(cat)}
              </span>
              <span
                className="rounded px-1 text-[10px] tabular-nums"
                style={
                  active
                    ? { background: `${accent}2e`, color: accent }
                    : undefined
                }
              >
                <span className={active ? "" : "text-muted"}>{count}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
