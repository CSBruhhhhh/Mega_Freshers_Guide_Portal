"use client";

import type { Role } from "@/types/database";

const ROLES: { value: Role; label: string; desc: string }[] = [
  { value: "fresher", label: "Fresher", desc: "Browse tips" },
  { value: "senior", label: "Senior", desc: "Submit tips" },
  { value: "moderator", label: "Moderator", desc: "Review & manage" },
];

interface RoleSwitcherProps {
  currentRole: Role;
  onRoleChange: (role: Role) => void;
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
      {ROLES.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onRoleChange(value)}
          title={ROLES.find((r) => r.value === value)?.desc}
          className={`cursor-pointer rounded-md px-3 py-1.5 font-mono text-xs transition-all ${
            currentRole === value
              ? "bg-amber text-black font-bold shadow-sm"
              : "text-muted hover:text-foreground hover:bg-card-hover"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
