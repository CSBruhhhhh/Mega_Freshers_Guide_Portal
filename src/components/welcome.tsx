"use client";

import { motion } from "framer-motion";
import { CollegeMark } from "./college-mark";
import { tint } from "@/lib/utils";

export type College = {
  id: string;
  name: string;
  place: string;
  /**
   * Official campus logo under public/colleges. Trademarks of VIT — used here
   * only to identify the actual institution. Omitted where the campus site
   * renders its mark as inline SVG we can't extract (VIT-AP), which falls back
   * to the drawn mark in <CollegeIcon>.
   */
  logo?: string;
  /**
   * Whether the logo artwork is light or dark, which decides the plate colour
   * behind it. VIT's campus marks aren't consistent: Vellore/Chennai/Bhopal
   * ship white wordmarks for dark headers, VIT-AP's is dark maroon on white.
   * Getting this wrong makes the logo invisible.
   */
  logoTone?: "light" | "dark";
  /** Only Vellore has data behind it; the rest are groundwork, not promises. */
  available: boolean;
  accent: string;
};

export const COLLEGES: College[] = [
  {
    id: "vit-vellore",
    name: "VIT Vellore",
    place: "Vellore, Tamil Nadu",
    logo: "/colleges/vit-vellore.webp",
    available: true,
    accent: "var(--c-purple)",
  },
  {
    id: "vit-chennai",
    name: "VIT Chennai",
    place: "Chennai, Tamil Nadu",
    logo: "/colleges/vit-chennai.png",
    available: false,
    accent: "var(--c-blue)",
  },
  {
    id: "vit-ap",
    name: "VIT-AP",
    place: "Amaravati, Andhra Pradesh",
    logo: "/colleges/vit-ap.png",
    logoTone: "dark",
    available: false,
    accent: "var(--c-cyan)",
  },
  {
    id: "vit-bhopal",
    name: "VIT Bhopal",
    place: "Bhopal, Madhya Pradesh",
    logo: "/colleges/vit-bhopal.png",
    available: false,
    accent: "var(--c-red)",
  },
];

interface WelcomeProps {
  onSelect: (college: College) => void;
}

const SPRING = { type: "spring" as const, damping: 26, stiffness: 260 };

export function Welcome({ onSelect }: WelcomeProps) {
  return (
    <motion.div
      className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="w-full max-w-3xl text-center"
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...SPRING, delay: 0.05 }}
      >
        <p className="eyebrow mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1 backdrop-blur">
          <span className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-purple" />
          Crowdsourced · unofficial · honest
        </p>

        {/* layoutId pairs with the header brand, so this headline physically
            travels up into the nav bar when a campus is picked. */}
        <motion.h1
          layoutId="brand-mark"
          transition={SPRING}
          className="gradient-text text-5xl font-black leading-[1.02] tracking-tighter sm:text-7xl"
        >
          MEGA FRESHERS&apos; GUIDE
        </motion.h1>

        <motion.p
          className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-secondary sm:text-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          The campus intel orientation never gave you — written by seniors who
          already made the mistakes, screened by AI, checked by moderators.
        </motion.p>
      </motion.div>

      <motion.p
        className="eyebrow mb-5 mt-14"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        Pick your campus
      </motion.p>

      <div className="grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        {COLLEGES.map((college, i) => (
          <motion.button
            key={college.id}
            layoutId={`college-${college.id}`}
            onClick={() => college.available && onSelect(college)}
            disabled={!college.available}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.35 + i * 0.07 }}
            whileHover={college.available ? { y: -4 } : undefined}
            whileTap={college.available ? { scale: 0.98 } : undefined}
            className={`panel spotlight group relative overflow-hidden p-5 text-left ${
              college.available
                ? "cursor-pointer"
                : "cursor-not-allowed opacity-45"
            }`}
            style={
              college.available
                ? { borderColor: `${tint(college.accent, 33)}` }
                : undefined
            }
          >
            <span
              aria-hidden
              className="absolute left-0 top-0 h-full w-[3px] origin-top transition-transform duration-300 group-hover:scale-y-100"
              style={{
                background: `linear-gradient(180deg, ${college.accent}, transparent)`,
                transform: college.available ? "scaleY(1)" : "scaleY(0.3)",
              }}
            />

            <div className="flex items-center gap-3">
              <CollegeMark college={college} />

              <div className="min-w-0 flex-1">
                <p className="text-base font-bold leading-tight">{college.name}</p>
                <p className="mt-0.5 text-xs text-muted">{college.place}</p>
              </div>

              {college.available ? (
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm transition-transform duration-300 group-hover:translate-x-1"
                  style={{ color: college.accent, background: `${tint(college.accent, 12)}` }}
                  aria-hidden
                >
                  →
                </span>
              ) : (
                <span className="chip shrink-0 bg-surface-3 text-muted">Coming later</span>
              )}
            </div>
          </motion.button>
        ))}
      </div>

      <motion.p
        className="mt-10 max-w-md text-center text-xs leading-relaxed text-muted"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        Only Vellore has tips behind it right now. The other campuses are listed
        so the structure is ready — not because they have content.
      </motion.p>
    </motion.div>
  );
}
