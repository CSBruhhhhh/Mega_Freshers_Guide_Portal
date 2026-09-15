"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  resultCount?: number;
}

/**
 * The "quick search" tag row that used to sit under this input was removed on
 * purpose: it duplicated both the search box and the category pills, and cost
 * a full row of visual noise above the content. Search should recede until
 * someone reaches for it.
 */
export function SearchBar({ value, onChange, resultCount }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // '/' or Ctrl/Cmd+K focuses search; Escape clears it.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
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
    <div className="group relative flex items-center">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-4 h-4 w-4 text-muted transition-colors group-focus-within:text-purple-light"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>

      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search tips — food, hostel blocks, Gate 2, PRP…"
        aria-label="Search tips"
        className="w-full rounded-2xl border border-border bg-surface/60 py-3.5 pl-11 pr-28 text-[15px] text-foreground backdrop-blur-md transition-all placeholder:text-muted/70 focus:border-purple/60 focus:bg-surface focus:shadow-[0_0_0_4px_rgba(177,74,255,0.12)] focus:outline-none"
      />

      <div className="absolute right-3 flex items-center gap-2 text-[11px]">
        <AnimatePresence mode="wait">
          {value.trim() ? (
            <motion.div
              key="active"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              className="flex items-center gap-2"
            >
              {resultCount !== undefined && (
                <span className="rounded-full bg-purple/15 px-2 py-0.5 font-medium text-purple-light">
                  {resultCount} {resultCount === 1 ? "match" : "matches"}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="cursor-pointer rounded-full px-1.5 text-muted transition-colors hover:text-foreground"
              >
                ✕
              </button>
            </motion.div>
          ) : (
            <motion.kbd
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="hidden rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono text-muted sm:inline-block"
            >
              /
            </motion.kbd>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
