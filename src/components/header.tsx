"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import type { College } from "./welcome";
import { AuthButton } from "./auth-button";
import type { Viewer } from "@/lib/use-viewer";
import { CollegeMark } from "./college-mark";
import { ThemeToggle } from "./theme-toggle";

interface HeaderProps {
  viewer: Viewer | null | undefined;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  college?: College;
  onChangeCollege?: () => void;
}

const TICKER = [
  "Crowdsourced campus intel",
  "The stuff orientation skips",
  "By seniors · for freshers",
  "VIT Vellore",
];

export function Header({
  viewer,
  onSignIn,
  onSignOut,
  college,
  onChangeCollege,
}: HeaderProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50">
      {/* Kinetic ticker strip. Hidden on phones, where a sticky header needs
          every pixel of height it can give back to the content. */}
      <div className="marquee relative hidden overflow-hidden border-b border-border/60 bg-background/80 py-1 backdrop-blur sm:block">
        <div className="marquee-track">
          {/* Rendered twice so the -50% translate loops seamlessly */}
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {TICKER.map((item, i) => (
                <span
                  key={`${copy}-${i}`}
                  className="eyebrow flex items-center whitespace-nowrap text-muted/80"
                >
                  {item}
                  <span className="mx-6 h-1 w-1 rounded-full bg-purple/70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-border/70 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:py-3">
          <div className="flex min-w-0 items-center gap-3">
            <motion.h1
              layoutId="brand-mark"
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              className="gradient-text truncate text-base font-black tracking-tight sm:text-lg"
            >
              <span className="sm:hidden">MFG</span>
              <span className="hidden sm:inline">MEGA FRESHERS&apos; GUIDE</span>
            </motion.h1>

            {/* Hidden on phones to make room for the nav; the footer's
                "Change campus" covers it there. */}
            {college && (
              <button
                onClick={onChangeCollege}
                title="Change campus"
                className="group hidden shrink-0 cursor-pointer items-center gap-2 rounded-full border sm:flex border-border bg-surface/70 py-1 pl-1.5 pr-2.5 text-xs font-medium text-secondary transition-colors hover:border-border-bright hover:text-foreground"
              >
                <CollegeMark college={college} variant="badge" />
                <span className="hidden min-[400px]:inline">{college.name}</span>
                <span className="text-muted transition-transform duration-300 group-hover:rotate-180 group-hover:text-purple-light">
                  ⇄
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-3">
            <nav className="flex items-center gap-0.5 text-[13px] font-medium">
              {[
                { href: "/", label: "Tips" },
                { href: "/join", label: "Joining VIT" },
              ].map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative whitespace-nowrap rounded-full px-2.5 py-1.5 transition-colors sm:px-3 ${
                      active ? "text-foreground" : "text-muted hover:text-secondary"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="header-nav"
                        className="absolute inset-0 rounded-full bg-surface-3"
                        transition={{ type: "spring", damping: 30, stiffness: 380 }}
                      />
                    )}
                    <span className="relative">{link.label}</span>
                  </Link>
                );
              })}
            </nav>
            <ThemeToggle />
            <AuthButton viewer={viewer} onSignIn={onSignIn} onSignOut={onSignOut} />
          </div>
        </div>
      </div>

      {/* Spectrum hairline under the bar */}
      <div className="spectrum-bg h-px w-full opacity-60" />
    </header>
  );
}
