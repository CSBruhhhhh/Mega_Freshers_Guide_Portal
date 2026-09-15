"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  resultCount?: number;
  totalCount?: number;
}

const POPULAR_TAGS = [
  "Gate 2",
  "PRP",
  "Mess",
  "Night Canteen",
  "WiFi",
  "Academics",
  "Hostel",
];

export function SearchBar({
  value,
  onChange,
  resultCount,
  totalCount,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Global '/' or 'Ctrl+K' / 'Cmd+K' keyboard shortcut to focus search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Don't intercept if user is typing inside an input/textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        if (e.key === "Escape" && document.activeElement === inputRef.current) {
          onChange("");
          inputRef.current?.blur();
        }
        return;
      }

      if (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onChange]);

  return (
    <div className="w-full space-y-2">
      {/* Search Input Bar */}
      <div className="group relative flex items-center">
        {/* Left Search Icon */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-3.5 font-mono text-xs text-muted transition-colors group-focus-within:text-purple-light"
        >
          🔍
        </span>

        {/* The Input */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search campus tips by keyword, location (e.g. Gate 2, PRP, mess)..."
          className="w-full rounded-xl border border-border bg-surface/70 py-2.5 pl-10 pr-24 text-sm text-foreground shadow-sm backdrop-blur-md transition-all placeholder:text-muted/70 focus:border-purple/70 focus:bg-surface focus:shadow-[0_0_20px_-4px_rgba(177,74,255,0.3)] focus:outline-none"
        />

        {/* Right Status / Keyboard Badge / Clear Button */}
        <div className="absolute right-3 flex items-center gap-2 font-mono text-[10px]">
          <AnimatePresence>
            {value.trim() ? (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                type="button"
                onClick={() => {
                  onChange("");
                  inputRef.current?.focus();
                }}
                className="cursor-pointer rounded bg-surface-3 px-1.5 py-0.5 text-muted hover:text-foreground"
                title="Clear search (Esc)"
              >
                ✕ Esc
              </motion.button>
            ) : (
              <span className="hidden rounded border border-border/80 bg-surface-2 px-1.5 py-0.5 text-muted sm:inline-block">
                Press <kbd className="font-bold text-purple-light">/</kbd>
              </span>
            )}
          </AnimatePresence>

          {value.trim() && resultCount !== undefined && (
            <span className="rounded bg-purple/20 px-1.5 py-0.5 text-purple-light">
              {resultCount} match{resultCount === 1 ? "" : "es"}
            </span>
          )}
        </div>
      </div>

      {/* Instant Suggestion / Filter Tags */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10px] text-muted">
        <span className="text-muted/60">Quick search:</span>
        {POPULAR_TAGS.map((tag) => {
          const isSelected = value.toLowerCase() === tag.toLowerCase();
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onChange(isSelected ? "" : tag)}
              className={`cursor-pointer rounded border px-2 py-0.5 transition-all active:scale-95 ${
                isSelected
                  ? "border-purple/80 bg-purple/25 font-bold text-purple-light shadow-[0_0_10px_rgba(177,74,255,0.3)]"
                  : "border-border/60 bg-surface-2/60 hover:border-border-bright hover:text-foreground"
              }`}
            >
              #{tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}
