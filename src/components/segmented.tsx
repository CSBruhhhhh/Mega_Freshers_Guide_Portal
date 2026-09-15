"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export type SegmentOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** Optional count shown after the label. */
  count?: number;
  title?: string;
  /** Accent for the active pill. Defaults to purple. */
  tone?: string;
};

interface SegmentedProps<T extends string> {
  /** Unique per instance — framer-motion uses it to animate the pill. */
  id: string;
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * The one toggle used everywhere: view mode, sort, moderator tabs, queue
 * filters. The active pill slides between options via a shared layoutId
 * rather than each button owning its own background, which is what makes the
 * switch read as one physical control instead of N separate buttons.
 */
export function Segmented<T extends string>({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  size = "md",
  className = "",
}: SegmentedProps<T>) {
  const sm = size === "sm";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 rounded-xl border border-border bg-surface/70 p-1 backdrop-blur-md ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const tone = opt.tone ?? "var(--purple)";

        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={`relative cursor-pointer whitespace-nowrap rounded-lg font-semibold transition-colors duration-200 ${
              sm ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]"
            } ${active ? "text-foreground" : "text-muted hover:text-secondary"}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ type: "spring", damping: 30, stiffness: 380 }}
                className="absolute inset-0 rounded-lg"
                style={{
                  background: `color-mix(in srgb, ${tone} 18%, transparent)`,
                  boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tone} 45%, transparent), 0 0 18px -8px ${tone}`,
                }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.label}
              {opt.count !== undefined && (
                <span
                  className={`rounded-md px-1.5 text-2xs tabular-nums transition-colors ${
                    active ? "bg-white/10 text-foreground" : "bg-surface-3 text-muted"
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
