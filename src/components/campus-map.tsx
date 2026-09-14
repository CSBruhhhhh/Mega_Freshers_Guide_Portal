"use client";

import { useState } from "react";

/**
 * Static HD campus map.
 *
 * Deliberately non-interactive: no clickable footprints, no Leaflet, no tile
 * requests. It's an SVG, so it stays sharp at any zoom — "HD" here means
 * resolution-independent rather than a big raster.
 *
 * Generated from OpenStreetMap building data; see supabase/ and TASKS.md for
 * how it was produced.
 */
const MAP_SRC = "/vit-campus-hd.svg";

const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;

export function CampusMap() {
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOM_STEPS[zoomIndex];

  return (
    <div className="space-y-3">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
          <span className="text-purple">◆</span> VIT Vellore campus
        </p>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
            disabled={zoomIndex === 0}
            aria-label="Zoom out"
            className="chamfer cursor-pointer border border-border px-2.5 py-1 font-mono text-[11px] text-secondary transition-all hover:border-border-bright hover:text-foreground active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-[3rem] text-center font-mono text-[11px] tabular-nums text-muted">
            {zoom}×
          </span>
          <button
            onClick={() =>
              setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))
            }
            disabled={zoomIndex === ZOOM_STEPS.length - 1}
            aria-label="Zoom in"
            className="chamfer cursor-pointer border border-border px-2.5 py-1 font-mono text-[11px] text-secondary transition-all hover:border-border-bright hover:text-foreground active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>

          <a
            href={MAP_SRC}
            target="_blank"
            rel="noopener noreferrer"
            className="chamfer ml-1 cursor-pointer border border-purple/50 bg-purple/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-purple-light transition-all hover:bg-purple/25 active:scale-95"
          >
            Open full size ↗
          </a>
        </div>
      </div>

      {/* Scroll container — at >1x the map overflows and you pan by scrolling. */}
      <div
        className="panel overflow-auto"
        style={{ maxHeight: "clamp(420px, 72vh, 900px)" }}
      >
        {/* Plain <img> of a local SVG: next/image would add no value for a
            vector that's already resolution-independent. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={MAP_SRC}
          alt="VIT Vellore campus map showing academic blocks, hostels, canteens, amenities and grounds"
          className="block h-auto transition-[width] duration-300 ease-out"
          style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
        />
      </div>

      <p className="font-mono text-[10px] leading-relaxed text-muted">
        Building footprints and names from OpenStreetMap contributors (ODbL),
        rendered as vector — zoom in as far as you like, it won&apos;t pixelate.
        Room-level detail isn&apos;t in open data, so this stops at buildings.
      </p>
    </div>
  );
}
