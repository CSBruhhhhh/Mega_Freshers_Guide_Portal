#!/usr/bin/env python3
"""
Render public/vit-campus-hd.svg from src/lib/campus.geojson.json.

Vector output on purpose: "HD" here means resolution-independent, not a large
raster. Re-run after regenerating the geojson:

    python scripts/build-campus-map.py
"""

import html
import json
import math
import os

GEO = "src/lib/campus.geojson.json"
CONTEXT = "src/lib/campus-context.json"
OUT = "public/vit-campus-hd.svg"

# Ground layers, drawn beneath the buildings. Order matters: later entries
# paint on top, so footpaths sit above roads and roads above the greens.
CONTEXT_STYLE = {
    "green": {"fill": "#16301f", "stroke": "#1e4029", "width": 1.5},
    "water": {"fill": "#123a52", "stroke": "#1d5c7e", "width": 2},
    "road_minor": {"stroke": "#2f3350", "width": 3.5},
    "road_major": {"stroke": "#4a4f73", "width": 7},
    "rail": {"stroke": "#57506b", "width": 3, "dash": "10 8"},
    "footway": {"stroke": "#2a2c42", "width": 1.4, "dash": "5 5"},
}
CONTEXT_ORDER = ["green", "water", "rail", "road_minor", "road_major", "footway"]

KIND = {
    "academic": ("#f97316", "Academic & Administration"),
    "mens_hostel": ("#2dd4a0", "Men's Hostels"),
    "ladies_hostel": ("#facc15", "Ladies' Hostels"),
    "stores": ("#e879f9", "Stores & Canteens"),
    "amenities": ("#f87171", "Amenities"),
    "induction": ("#4ade80", "Grounds & Sports"),
    "transit": ("#38bdf8", "Gates & Parking"),
}
# These always get a label; everything else needs to be big enough to fit one.
MAJOR = {"academic", "mens_hostel", "ladies_hostel"}
MIN_LABEL_AREA = 2600

MAP_W = 2400
PAD = 40
HEADER = 120


def main() -> None:
    geo = json.load(open(GEO, encoding="utf-8"))
    (minlat, minlon), (maxlat, maxlon) = geo["bounds"]

    # Equirectangular: over a ~1.7km campus the distortion is negligible and
    # the maths stays auditable.
    kx = math.cos(math.radians((minlat + maxlat) / 2))
    span_x = (maxlon - minlon) * kx
    span_y = maxlat - minlat
    map_h = round(MAP_W * span_y / span_x)
    w = MAP_W + PAD * 2
    h = map_h + PAD * 2 + HEADER

    def proj(lon, lat):
        return (
            PAD + (lon - minlon) * kx / span_x * MAP_W,
            HEADER + PAD + (maxlat - lat) / span_y * map_h,
        )

    def rings(feature):
        g = feature["geometry"]
        if g["type"] == "Polygon":
            return [g["coordinates"][0]]
        if g["type"] == "MultiPolygon":
            return [p[0] for p in g["coordinates"]]
        return []

    def centroid(ring):
        pts = [proj(lon, lat) for lon, lat in ring]
        a = cx = cy = 0.0
        for i in range(len(pts) - 1):
            x0, y0 = pts[i]
            x1, y1 = pts[i + 1]
            cross = x0 * y1 - x1 * y0
            a += cross
            cx += (x0 + x1) * cross
            cy += (y0 + y1) * cross
        if abs(a) < 1e-9:
            return pts[0], 0.0
        a *= 0.5
        return (cx / (6 * a), cy / (6 * a)), abs(a)

    e = html.escape  # every text node goes through this — an unescaped & breaks the XML

    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" '
        f'width="{w}" height="{h}" font-family="ui-monospace,monospace">',
        "<defs>"
        '<linearGradient id="spectrum" x1="0" x2="1">'
        '<stop offset="0" stop-color="#ff3b5c"/><stop offset="0.35" stop-color="#b14aff"/>'
        '<stop offset="0.7" stop-color="#2f7bff"/><stop offset="1" stop-color="#22d3ee"/>'
        "</linearGradient>"
        "<style>"
        ".bldg{stroke-linejoin:round}"
        ".lbl{fill:#fff;paint-order:stroke;stroke:#04040a;stroke-width:5px;"
        "stroke-linejoin:round;text-anchor:middle;font-weight:700}"
        "</style></defs>",
        f'<rect width="{w}" height="{h}" fill="#06070d"/>',
        f'<rect width="{w}" height="{HEADER}" fill="#0d1326"/>',
        f'<rect y="{HEADER - 3}" width="{w}" height="3" fill="url(#spectrum)"/>',
        f'<text x="{w / 2}" y="52" fill="#fff" font-size="30" font-weight="800" '
        f'text-anchor="middle" letter-spacing="3">{e("VIT VELLORE — CAMPUS MAP")}</text>',
        f'<text x="{w / 2}" y="86" fill="#8b83a8" font-size="17" text-anchor="middle" '
        f'letter-spacing="2">'
        f'{e("Mega Freshers’ Guide · building data © OpenStreetMap contributors (ODbL)")}</text>',
    ]

    # ── Ground: greens, water, rail, roads, footpaths ──────────────────────
    # Without these the buildings read as blocks floating in a void.
    if os.path.exists(CONTEXT):
        ctx = json.load(open(CONTEXT, encoding="utf-8"))
        by_kind = {}
        for f in ctx["features"]:
            by_kind.setdefault(f["properties"]["kind"], []).append(f)

        for kind in CONTEXT_ORDER:
            style = CONTEXT_STYLE[kind]
            dash = f' stroke-dasharray="{style["dash"]}"' if style.get("dash") else ""
            for f in by_kind.get(kind, []):
                g = f["geometry"]
                if g["type"] == "Polygon":
                    pts = " ".join(
                        f"{x:.1f},{y:.1f}"
                        for x, y in (proj(a, b) for a, b in g["coordinates"][0])
                    )
                    out.append(
                        f'<polygon points="{pts}" fill="{style["fill"]}" '
                        f'stroke="{style["stroke"]}" stroke-width="{style["width"]}"/>'
                    )
                else:
                    pts = " ".join(
                        f"{x:.1f},{y:.1f}" for x, y in (proj(a, b) for a, b in g["coordinates"])
                    )
                    out.append(
                        f'<polyline points="{pts}" fill="none" stroke="{style["stroke"]}" '
                        f'stroke-width="{style["width"]}" stroke-linecap="round" '
                        f'stroke-linejoin="round"{dash}/>'
                    )

        # Label the lake — it's the landmark everyone navigates by.
        for f in by_kind.get("water", []):
            if not f["properties"].get("name"):
                continue
            ring = f["geometry"]["coordinates"][0]
            pts = [proj(lon, lat) for lon, lat in ring]
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            out.append(
                f'<text class="lbl" x="{cx:.0f}" y="{cy:.0f}" font-size="20" '
                f'fill="#7dd3fc" font-style="italic">{e(f["properties"]["name"])}</text>'
            )

    feats = geo["features"]

    # Unnamed footprints first, as ground texture.
    for f in feats:
        if f["properties"]["name"]:
            continue
        for r in rings(f):
            pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (proj(a, b) for a, b in r))
            out.append(
                f'<polygon class="bldg" points="{pts}" fill="#1b1f33" '
                f'stroke="#2b3150" stroke-width="1"/>'
            )

    labels = []
    for f in feats:
        name = f["properties"]["name"]
        if not name:
            continue
        kind = f["properties"]["kind"]
        color = KIND.get(kind, ("#8b83a8", ""))[0]
        best = None
        for r in rings(f):
            pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (proj(a, b) for a, b in r))
            out.append(
                f'<polygon class="bldg" points="{pts}" fill="{color}" '
                f'fill-opacity="0.82" stroke="{color}" stroke-width="1.6"/>'
            )
            c, area = centroid(r)
            if best is None or area > best[1]:
                best = (c, area)
        if best and (kind in MAJOR or best[1] > MIN_LABEL_AREA):
            labels.append((best[0], name, kind, best[1]))

    # Labels last so nothing paints over them; biggest first.
    for (cx, cy), name, kind, _ in sorted(labels, key=lambda l: -l[3]):
        size = 17 if kind in MAJOR else 13
        out.append(
            f'<text class="lbl" x="{cx:.0f}" y="{cy:.0f}" font-size="{size}">'
            f"{e(name)}</text>"
        )

    lx, ly = PAD + 24, HEADER + PAD + 24
    out.append(
        f'<rect x="{lx - 16}" y="{ly - 30}" width="430" height="{34 * len(KIND) + 52}" '
        f'rx="10" fill="#080b16" fill-opacity="0.93" stroke="#2b3150" stroke-width="2"/>'
    )
    out.append(
        f'<text x="{lx}" y="{ly}" fill="#8b83a8" font-size="16" font-weight="700" '
        f'letter-spacing="2">LEGEND</text>'
    )
    for i, (k, (color, label)) in enumerate(KIND.items()):
        y = ly + 34 + i * 34
        n = sum(
            1 for f in feats if f["properties"]["kind"] == k and f["properties"]["name"]
        )
        out.append(f'<rect x="{lx}" y="{y - 15}" width="20" height="20" rx="4" fill="{color}"/>')
        out.append(
            f'<text x="{lx + 32}" y="{y}" fill="#d8d4e8" font-size="17">'
            f"{e(label)} ({n})</text>"
        )

    out.append("</svg>")
    open(OUT, "w", encoding="utf-8").write("\n".join(out))

    # Fail loudly rather than shipping an SVG the browser silently won't render.
    import xml.etree.ElementTree as ET

    ET.parse(OUT)

    print(f"wrote {OUT}  {w}x{h}  {os.path.getsize(OUT) / 1024:.0f} KB")
    print(f"labels: {len(labels)}  features: {len(feats)}")


if __name__ == "__main__":
    main()
