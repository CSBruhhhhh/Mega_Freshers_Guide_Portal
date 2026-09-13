"use client";

import { CATEGORIES, type Category } from "@/types/database";
import { CATEGORY_EMOJI, capitalize } from "@/lib/utils";

interface CategoryFilterProps {
  activeCategory: Category | null;
  onCategoryChange: (category: Category | null) => void;
}

export function CategoryFilter({
  activeCategory,
  onCategoryChange,
}: CategoryFilterProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
      {/* "All" button */}
      <button
        onClick={() => onCategoryChange(null)}
        className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-xs transition-all ${
          activeCategory === null
            ? "border-amber bg-amber-dim text-amber-light font-bold"
            : "border-border text-muted hover:border-muted hover:text-foreground"
        }`}
      >
        ✦ All
      </button>

      {CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => onCategoryChange(cat)}
          className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-xs transition-all ${
            activeCategory === cat
              ? "border-amber bg-amber-dim text-amber-light font-bold"
              : "border-border text-muted hover:border-muted hover:text-foreground"
          }`}
        >
          {CATEGORY_EMOJI[cat]} {capitalize(cat)}
        </button>
      ))}
    </div>
  );
}
