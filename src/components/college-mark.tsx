"use client";

import { useState } from "react";
import { CollegeIcon } from "./college-icon";
import type { College } from "./welcome";
import { tint } from "@/lib/utils";

interface CollegeMarkProps {
  college: College;
  /** "card" for the welcome grid, "badge" for the compact header chip. */
  variant?: "card" | "badge";
}

/**
 * Renders a campus's official wordmark, falling back to the drawn mark if the
 * file isn't present. That fallback matters: the logos are fetched by hand into
 * public/colleges, so a missing one should degrade to something deliberate
 * rather than a broken-image icon.
 *
 * The official marks are white wordmarks meant for VIT's dark headers, so they
 * sit on a dark plate — a white plate makes them invisible.
 */
export function CollegeMark({ college, variant = "card" }: CollegeMarkProps) {
  const [failed, setFailed] = useState(false);
  const showLogo = Boolean(college.logo) && !failed;
  // A dark logo on the dark plate would be invisible, so flip the plate.
  const plate = college.logoTone === "dark" ? "#ffffff" : "#0b0a12";

  if (variant === "badge") {
    return showLogo ? (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={college.logo}
        alt=""
        onError={() => setFailed(true)}
        className="h-3.5 w-9 rounded-sm object-contain object-left"
        style={
          college.logoTone === "dark"
            ? { background: "#ffffff", padding: "1px" }
            : undefined
        }
      />
    ) : (
      <CollegeIcon
        id={college.id}
        color={college.accent}
        className="h-3.5 w-3.5"
      />
    );
  }

  if (showLogo) {
    return (
      <span
        className="flex h-11 w-[84px] shrink-0 items-center justify-center rounded-lg px-2 transition-transform duration-300 group-hover:scale-105"
        style={{
          background: plate,
          border: `1px solid ${tint(college.accent, 22)}`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={college.logo}
          alt={`${college.name} logo`}
          onError={() => setFailed(true)}
          className="max-h-8 w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110"
      style={{
        background: `${tint(college.accent, 10)}`,
        border: `1px solid ${tint(college.accent, 22)}`,
      }}
    >
      <CollegeIcon id={college.id} color={college.accent} className="h-6 w-6" />
    </span>
  );
}
