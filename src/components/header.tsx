"use client";

import { motion } from "framer-motion";
import type { College } from "./welcome";
import { AuthButton } from "./auth-button";
import type { Viewer } from "@/lib/use-viewer";
import { CollegeMark } from "./college-mark";

interface HeaderProps {
  viewer: Viewer | null | undefined;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  college?: College;
  onChangeCollege?: () => void;
}

const TICKER = [
  "CROWDSOURCED CAMPUS INTEL",
  "THE STUFF ORIENTATION SKIPS",
  "BY SENIORS · FOR FRESHERS",
  "VIT VELLORE",
];

export function Header({
  viewer,
  onSignIn,
  onSignOut,
  college,
  onChangeCollege,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50">
      {/* Kinetic ticker strip */}
      <div className="marquee marquee-fast relative overflow-hidden border-b border-border/80 bg-black/80 py-1 backdrop-blur">
        <div className="marquee-track">
          {/* Rendered twice so the -50% translate loops seamlessly */}
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {TICKER.map((item, i) => (
                <span
                  key={`${copy}-${i}`}
                  className="flex items-center whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] text-muted"
                >
                  {item}
                  <span className="mx-5 text-purple">◆</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <motion.h1
              layoutId="brand-mark"
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              className="gradient-text text-lg font-black tracking-tight"
            >
              MEGA FRESHERS&apos; GUIDE
            </motion.h1>

            {college && (
              <button
                onClick={onChangeCollege}
                title="Change campus"
                className="group flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2 py-0.5 font-mono text-[10px] text-secondary transition-colors hover:border-border-bright hover:text-foreground"
              >
                <CollegeMark college={college} variant="badge" />
                {college.name}
                <span className="text-muted transition-colors group-hover:text-purple-light">
                  ⇄
                </span>
              </button>
            )}
          </div>

          <AuthButton viewer={viewer} onSignIn={onSignIn} onSignOut={onSignOut} />
        </div>
      </div>

      {/* Spectrum hairline under the bar */}
      <div className="spectrum-bg h-px w-full opacity-70" />
    </header>
  );
}
