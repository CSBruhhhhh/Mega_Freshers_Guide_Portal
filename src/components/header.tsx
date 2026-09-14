"use client";

import type { Role } from "@/types/database";
import { RoleSwitcher } from "./role-switcher";

interface HeaderProps {
  currentRole: Role;
  onRoleChange: (role: Role) => void;
}

const TICKER = [
  "CROWDSOURCED CAMPUS INTEL",
  "THE STUFF ORIENTATION SKIPS",
  "BY SENIORS · FOR FRESHERS",
  "VIT VELLORE",
];

export function Header({ currentRole, onRoleChange }: HeaderProps) {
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
          <div className="flex items-baseline gap-2.5">
            <h1 className="gradient-text text-lg font-black tracking-tight">
              MEGA FRESHERS&apos; GUIDE
            </h1>
            <span className="hidden font-mono text-[10px] uppercase tracking-widest text-muted sm:inline">
              {"// v0.3"}
            </span>
          </div>

          <RoleSwitcher currentRole={currentRole} onRoleChange={onRoleChange} />
        </div>
      </div>

      {/* Spectrum hairline under the bar */}
      <div className="spectrum-bg h-px w-full opacity-70" />
    </header>
  );
}
