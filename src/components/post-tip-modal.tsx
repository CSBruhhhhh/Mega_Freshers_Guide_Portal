"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useScrollLock } from "@/lib/hooks";
import { TipForm } from "./tip-form";

interface PostTipModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

/**
 * The post form used to live permanently in a sidebar. The bento layout has
 * no sidebar, and a form nobody is filling in shouldn't take up the page, so
 * it opens on demand instead.
 */
export function PostTipModal({ open, onClose, onSubmitted }: PostTipModalProps) {
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-xl"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Post a tip"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl"
          >
            <button
              onClick={onClose}
              aria-label="Close post form"
              className="absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-border bg-surface/80 text-muted transition-colors hover:text-foreground"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            <TipForm
              onSubmitted={() => {
                onSubmitted();
                onClose();
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
