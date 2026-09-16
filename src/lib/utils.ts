import type { Category, TipStatus } from "@/types/database";

/** Category → emoji mapping for visual density */
export const CATEGORY_EMOJI: Record<Category, string> = {
  food: "🍛",
  hostel: "🏠",
  academics: "📚",
  clubs: "🎭",
  transport: "🚌",
  general: "💡",
};

/**
 * Per-category accent, sampled across the purple→blue→red range so each
 * category is identifiable at a glance without a legend.
 * `text`/`border`/`glow` are raw CSS values — used in inline styles so the
 * colour can drive gradients and box-shadows, which utility classes can't.
 */
export const CATEGORY_COLOR: Record<Category, string> = {
  food: "var(--c-red)", // red — start of the spectrum
  clubs: "var(--c-pink)", // pink
  hostel: "var(--c-purple)", // purple
  general: "var(--c-indigo)", // indigo
  academics: "var(--c-blue)", // blue
  transport: "var(--c-cyan)", // cyan — end of the spectrum
};

/** Status → badge classes */
export const STATUS_STYLES: Record<TipStatus, string> = {
  pending: "bg-purple-dim/60 text-purple-light border-purple-dark/60",
  approved: "bg-green-dim text-green border-green/40",
  rejected: "bg-red-dim text-red-light border-red-dark/60",
  // Taken down after being live — greyed rather than red, because the tip
  // isn't necessarily bad, it's just no longer accurate.
  removed: "bg-surface-2 text-muted border-border",
};

export const STATUS_DOT: Record<TipStatus, string> = {
  pending: "bg-purple-light",
  approved: "bg-green",
  rejected: "bg-red",
  removed: "bg-muted",
};

/** Relative time formatting without external deps */
export function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const seconds = Math.floor(diff / 1000);

  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

/** Capitalize first letter */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Rough read time, shown as extra metadata on each tip. */
export function readTime(content: string): string {
  const words = content.trim().split(/\s+/).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

/**
 * A colour at `percent` opacity. Works for hex AND for theme variables like
 * "var(--c-red)", which the old `${color}1f` hex-suffix trick could not.
 */
export function tint(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}
