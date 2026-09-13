"use client";

import type { Role } from "@/types/database";
import { RoleSwitcher } from "./role-switcher";

interface HeaderProps {
  currentRole: Role;
  onRoleChange: (role: Role) => void;
}

export function Header({ currentRole, onRoleChange }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <h1 className="font-mono text-sm font-bold tracking-tight">
            <span className="text-amber">MEGA</span>{" "}
            <span className="text-foreground">FRESHERS&apos; GUIDE</span>
          </h1>
          <span className="hidden font-mono text-[10px] text-muted sm:inline">
            crowdsourced campus intel
          </span>
        </div>

        {/* Role switcher */}
        <RoleSwitcher currentRole={currentRole} onRoleChange={onRoleChange} />
      </div>
    </header>
  );
}
