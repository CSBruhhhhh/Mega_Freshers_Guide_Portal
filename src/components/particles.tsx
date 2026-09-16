"use client";

import { useEffect, useRef } from "react";

// Two brand hues, sparse and dim. The old four-colour, 28-speck field added to
// the "too much RGB" feeling. Hidden entirely in light mode (see globals.css).
const COLORS = ["#b14aff", "#5b8cff"];
const COUNT = 16;

type Speck = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
};

/**
 * Ambient drifting specks behind the content. Deliberately cheap: ~28 particles,
 * no collision, no connecting lines, and the loop stops entirely when the tab is
 * hidden or the user prefers reduced motion.
 */
export function Particles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let specks: Speck[] = [];
    let frame = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas || !ctx) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      specks = Array.from({ length: COUNT }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.06 - Math.random() * 0.14,
        r: 0.8 + Math.random() * 1.8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 0.1 + Math.random() * 0.25,
      }));
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (const s of specks) {
        s.x += s.vx;
        s.y += s.vy;

        // Wrap around rather than respawning, so density stays constant.
        if (s.y < -10) s.y = height + 10;
        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.shadowBlur = 10;
        ctx.shadowColor = s.color;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      frame = requestAnimationFrame(draw);
    }

    function start() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }

    function handleVisibility() {
      if (document.hidden) cancelAnimationFrame(frame);
      else start();
    }

    function handleResize() {
      resize();
      seed();
    }

    resize();
    seed();
    start();

    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="ambient-particles pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
