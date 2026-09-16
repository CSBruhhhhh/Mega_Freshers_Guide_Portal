"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme, type ThemePref } from "@/lib/theme";

const ICONS: Record<ThemePref, React.ReactNode> = {
  light: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  dark: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  system: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>
  ),
};

const OPTIONS: { value: ThemePref; label: string; hint: string }[] = [
  { value: "system", label: "System", hint: "Match your device" },
  { value: "dark", label: "Dark", hint: "True black, easy on OLED" },
  { value: "light", label: "Light", hint: "For daylight people" },
];

function Icon({ pref, className = "h-4 w-4" }: { pref: ThemePref; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[pref]}
    </svg>
  );
}

export function ThemeToggle() {
  const [pref, setPref] = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Theme: ${pref}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Theme"
        className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full border text-secondary transition-colors hover:border-border-bright hover:text-foreground ${
          open ? "border-border-bright" : "border-border"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={pref}
            initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.2 }}
            className="grid place-items-center"
          >
            <Icon pref={pref} />
          </motion.span>
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <>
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
              className="absolute right-0 z-50 mt-2 w-56 origin-top-right overflow-hidden rounded-2xl border border-border p-1.5 shadow-2xl"
              style={{ background: "var(--elevated)" }}
            >
              {OPTIONS.map((opt) => {
                const active = opt.value === pref;
                return (
                  <button
                    key={opt.value}
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      setPref(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      active ? "bg-purple/10" : "hover:bg-surface-2"
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                        active ? "bg-purple/15 text-purple-light" : "bg-surface-2 text-secondary"
                      }`}
                    >
                      <Icon pref={opt.value} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold">{opt.label}</span>
                      <span className="block text-2xs text-muted">{opt.hint}</span>
                    </span>
                    {active && <span className="text-sm text-purple-light">✓</span>}
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
