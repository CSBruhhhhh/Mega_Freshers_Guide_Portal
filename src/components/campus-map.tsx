"use client";

import { useState } from "react";

/**
 * Static HD campus map.
 *
 * Deliberately non-interactive: no clickable footprints, no Leaflet, no tile
 * requests. It's an SVG, so it stays sharp at any zoom — "HD" here means
 * resolution-independent rather than a big raster.
 *
 * Generated from OpenStreetMap building data by scripts/build-campus-map.py.
 */
const MAP_SRC = "/vit-campus-hd.svg";

const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;

export function CampusMap() {
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOM_STEPS[zoomIndex];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-cyan">Campus map</p>
          <h3 className="mt-1 text-xl font-bold tracking-tight">VIT Vellore</h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border bg-surface/70 p-1">
            <button
              onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
              disabled={zoomIndex === 0}
              aria-label="Zoom out"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-secondary transition-colors hover:bg-surface-3 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
            >
              −
            </button>
            <span className="min-w-[3rem] text-center text-xs font-semibold tabular-nums text-muted">
              {zoom}×
            </span>
            <button
              onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
              disabled={zoomIndex === ZOOM_STEPS.length - 1}
              aria-label="Zoom in"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-secondary transition-colors hover:bg-surface-3 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
            >
              +
            </button>
          </div>

          <a
            href={MAP_SRC}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-ghost"
          >
            Full size ↗
          </a>
        </div>
      </div>

      {/* Scroll container — at >1x the map overflows and you pan by scrolling. */}
      <div
        className="panel overflow-auto rounded-2xl"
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

      <p className="text-xs leading-relaxed text-muted">
        Building footprints and names from OpenStreetMap contributors (ODbL),
        drawn as vector, so it stays sharp at any zoom. Open data stops at
        buildings — no room numbers.
      </p>
    </div>
  );
}
