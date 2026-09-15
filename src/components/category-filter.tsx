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

type Pill = { id: Category | null; label: string; emoji: string; accent: string; count: number };

/**
 * On phones the pills form ONE horizontally swipeable row instead of wrapping
 * into three stacked rows, which used to push the first tip below the fold.
 * The row bleeds to the screen edge (-mx-4 px-4) so it reads as scrollable.
 */
export function CategoryFilter({
  activeCategory,
  onCategoryChange,
  counts,
  total,
}: CategoryFilterProps) {
  const pills: Pill[] = [
    { id: null, label: "All", emoji: "✦", accent: "#b14aff", count: total },
    ...CATEGORIES.map((cat) => ({
      id: cat,
      label: capitalize(cat),
      emoji: CATEGORY_EMOJI[cat],
      accent: CATEGORY_COLOR[cat],
      count: counts[cat] ?? 0,
    })),
  ];

  return (
    <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
      {pills.map((pill) => {
        const active = activeCategory === pill.id;
        const empty = pill.id !== null && pill.count === 0;

        return (
          <button
            key={pill.id ?? "all"}
            onClick={() => onCategoryChange(active && pill.id ? null : pill.id)}
            aria-pressed={active}
            title={empty ? `No ${pill.label.toLowerCase()} tips yet` : undefined}
            className={`group relative shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-medium transition-[transform,opacity] duration-200 active:scale-95 ${
              empty && !active ? "opacity-50 hover:opacity-80" : ""
            }`}
          >
            {active ? (
              <motion.span
                layoutId="activeFilterPill"
                transition={{ type: "spring", damping: 28, stiffness: 360 }}
                className="absolute inset-0 rounded-full"
                style={{
                  background: `${pill.accent}24`,
                  boxShadow: `inset 0 0 0 1px ${pill.accent}80, 0 0 22px -6px ${pill.accent}88`,
                }}
              />
            ) : (
              <span className="absolute inset-0 rounded-full border border-border bg-surface/60 transition-colors group-hover:border-border-bright group-hover:bg-surface-2/70" />
            )}

            <span
              className={`relative z-10 flex items-center gap-1.5 ${
                active ? "font-semibold" : "text-secondary group-hover:text-foreground"
              }`}
              style={active ? { color: pill.accent } : undefined}
            >
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:scale-125"
              >
                {pill.emoji}
              </span>
              {pill.label}
              <span
                className={`min-w-[1.1rem] rounded-full px-1.5 text-2xs tabular-nums ${
                  active ? "" : "bg-surface-3 text-muted"
                }`}
                style={active ? { background: `${pill.accent}33` } : undefined}
              >
                {pill.count}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
