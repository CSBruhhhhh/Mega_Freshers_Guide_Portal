/**
 * Campus marks.
 *
 * Deliberately NOT the official VIT logo — that's their trademark and this app
 * isn't affiliated with the university. Each mark instead references something
 * real about the city: Vellore Fort, the Chennai marina, the Amaravati stupa,
 * the Bhopal lakes. Drawn as inline SVG so they take the campus accent colour
 * and stay sharp at any size.
 */

interface CollegeIconProps {
  id: string;
  color: string;
  className?: string;
}

export function CollegeIcon({ id, color, className }: CollegeIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    // currentColor + CSS color, not stroke={color}: the colour can be a CSS
    // variable, and SVG presentation attributes don't resolve var().
    stroke: "currentColor",
    style: { color },
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (id) {
    // Vellore Fort — ramparts with a central tower, the city's landmark.
    case "vit-vellore":
      return (
        <svg {...common}>
          <path d="M3 20h18" />
          <path d="M4 20v-7l2-1.5L8 13v7" />
          <path d="M16 20v-7l2-1.5L20 13v7" />
          <path d="M9 20v-9h6v9" />
          <path d="M12 11V6" />
          <path d="M12 6l3 1.2L12 8.4" fill="currentColor" />
          <path d="M9 14.5h6" />
        </svg>
      );

    // Chennai — marina shoreline under a skyline.
    case "vit-chennai":
      return (
        <svg {...common}>
          <path d="M4 21h16" />
          <path d="M5 21V9l3-2 3 2v12" />
          <path d="M14 21V12l3-1.5 3 1.5v9" />
          <path d="M8 12v.01M8 15v.01M17 15v.01" />
          <path d="M3 17.5c1.6 0 1.6 1.2 3.2 1.2s1.6-1.2 3.2-1.2" opacity="0.55" />
        </svg>
      );

    // Amaravati — the stupa dome on a plinth.
    case "vit-ap":
      return (
        <svg {...common}>
          <path d="M3 21h18" />
          <path d="M5 21v-3h14v3" />
          <path d="M6.5 18a5.5 5.5 0 0 1 11 0" />
          <path d="M12 12.5V8" />
          <path d="M10.4 8h3.2" />
          <path d="M12 5.5v1.2" />
        </svg>
      );

    // Bhopal — the upper and lower lakes against the hills.
    case "vit-bhopal":
      return (
        <svg {...common}>
          <path d="M3 20.5h18" />
          <path d="M3 15.5l5-6 3.5 4L15 8l6 7.5" />
          <path d="M4 18.2c1.7 0 1.7 1.1 3.4 1.1s1.7-1.1 3.4-1.1 1.7 1.1 3.4 1.1 1.7-1.1 3.4-1.1" opacity="0.6" />
          <circle cx="16.5" cy="5.5" r="1.6" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <path d="M3 20h18" />
          <path d="M6 20V10l6-4 6 4v10" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );
  }
}
