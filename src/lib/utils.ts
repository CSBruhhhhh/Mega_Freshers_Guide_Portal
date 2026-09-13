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

/** Status → badge color class mapping */
export const STATUS_STYLES: Record<TipStatus, string> = {
  pending: "bg-amber-dim text-amber-light",
  approved: "bg-green-950 text-green-400",
  rejected: "bg-red-950 text-red-400",
};

/** Relative time formatting without external deps */
export function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const seconds = Math.floor(diff / 1000);

  if (seconds < 0) return "just now";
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
