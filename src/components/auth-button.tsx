"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Viewer } from "@/lib/use-viewer";
import { tierFor } from "@/lib/reputation";

interface AuthButtonProps {
  viewer: Viewer | null | undefined;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

/** Google's mark, inline so it needs no network request or image asset. */
function GoogleGlyph() {
  return (
    <svg viewBox="0 0 48 48" className="h-3.5 w-3.5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5h-1.9V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H24v8h11.3a12.1 12.1 0 0 1-4.1 5.6l6.2 5.2C36.9 41.2 44 36 44 24c0-1.2-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

export function AuthButton({ viewer, onSignIn, onSignOut }: AuthButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Still checking the session. A placeholder keeps the header from jumping.
  if (viewer === undefined) {
    return (
      <span className="skeleton h-7 w-24 rounded-md" aria-hidden />
    );
  }

  if (viewer === null) {
    return (
      <button
        onClick={async () => {
          setBusy(true);
          try {
            await onSignIn();
          } finally {
            setBusy(false);
          }
        }}
        disabled={busy}
        className="chamfer flex cursor-pointer items-center gap-2 border border-border bg-surface/80 px-3 py-1.5 font-mono text-[11px] text-foreground transition-all hover:border-border-bright active:scale-95 disabled:opacity-60"
      >
        <GoogleGlyph />
        {busy ? "Redirecting…" : "Sign in"}
      </button>
    );
  }

  const tier = tierFor(viewer.approvedCount);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-surface/80 px-2 py-1 transition-colors hover:border-border-bright"
      >
        {viewer.avatarUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={viewer.avatarUrl}
            alt=""
            className="h-5 w-5 rounded-full object-cover"
          />
        ) : (
          <span
            className="grid h-5 w-5 place-items-center rounded-full font-mono text-[9px] font-bold"
            style={{ background: `${tier.color}22`, color: tier.color }}
            aria-hidden
          >
            {viewer.name.slice(0, 1).toUpperCase()}
          </span>
        )}

        <span className="max-w-[9rem] truncate font-mono text-[11px] text-secondary">
          {viewer.name}
        </span>

        {/* One badge, not two — a head developer already counts as a moderator,
            so showing both would be noise. Highest role wins, and DEV gets the
            spectrum fill to read as the tier above MOD. */}
        {viewer.isHeadDeveloper ? (
          <span className="dev-badge-chip rounded px-1.5 py-px">
            <span className="dev-badge font-mono text-[9px] font-bold uppercase tracking-wider">
              dev
            </span>
          </span>
        ) : (
          viewer.isModerator && (
            <span className="rounded bg-red/15 px-1 py-px font-mono text-[9px] font-bold uppercase tracking-wider text-red-light">
              mod
            </span>
          )
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Click-away layer */}
            <button
              className="fixed inset-0 z-40 cursor-default"
              aria-hidden
              tabIndex={-1}
              onClick={() => setOpen(false)}
            />

            <motion.div
              role="menu"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ type: "spring", damping: 26, stiffness: 320 }}
              // .glass is 66% opaque, which is fine for panels sitting on the
              // page but unreadable for a menu floating over content. Menus
              // need to be near-solid: legibility beats the effect.
              className="glass absolute right-0 z-50 mt-2 w-60 overflow-hidden p-3 shadow-2xl"
              style={{ background: "rgba(10, 9, 16, 0.98)" }}
            >
              <p className="truncate text-[13px] font-semibold">{viewer.name}</p>
              <p className="mt-0.5 font-mono text-[10px] text-muted">
                <span style={{ color: tier.color }}>{tier.label}</span>
                {" · "}
                {viewer.approvedCount} approved · {viewer.karma} karma
              </p>

              <p className="mt-2 font-mono text-[10px] text-muted">
                role: <span className="text-secondary">{viewer.role}</span>
                {!viewer.isModerator && (
                  <span className="block mt-1 leading-relaxed text-muted/80">
                    Moderator access is granted by an existing moderator, not
                    chosen here.
                  </span>
                )}
              </p>

              <button
                onClick={async () => {
                  setOpen(false);
                  await onSignOut();
                }}
                className="chamfer mt-3 w-full cursor-pointer border border-border px-2.5 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-border-bright hover:text-foreground active:scale-95"
              >
                Sign out
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
