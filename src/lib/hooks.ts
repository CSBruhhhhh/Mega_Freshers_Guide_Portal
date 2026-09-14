"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reveal-on-scroll. Returns a ref to attach and whether the element has entered
 * the viewport at least once (it doesn't re-hide on scroll back up — replaying
 * the animation every pass is the thing that makes scroll sites feel cheap).
 */
export function useReveal<T extends HTMLElement>(rootMargin = "-40px") {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Reveal is purely visual, so the class goes straight onto the node. Routing
    // it through React state would re-render every card on every scroll pass for
    // no benefit (and trips react-hooks/set-state-in-effect).
    const reveal = () => el.classList.add("reveal-in");

    // No IntersectionObserver (or reduced motion): show everything immediately.
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      reveal();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          reveal();
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return ref;
}

/**
 * Animates a number up to `value` once `active` is true. Driven by rAF rather
 * than an interval so it tracks the display refresh and settles exactly on the
 * target instead of drifting.
 */
export function useCountUp(value: number, active = true, duration = 900) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active) return;

    // Reduced motion collapses the duration to zero rather than short-circuiting,
    // so the value still lands via the rAF callback (one frame, no animation)
    // instead of a synchronous setState in the effect body.
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : duration;

    let frame = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const progress = ms <= 0 ? 1 : Math.min(1, (now - start) / ms);
      // easeOutExpo — fast start, gentle settle
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, active, duration]);

  return display;
}

/**
 * Pointer-tracking tilt + spotlight. Writes CSS custom properties straight to
 * the node on mousemove instead of going through React state, so a 60fps
 * pointer doesn't trigger 60 re-renders a second.
 */
export function useTilt<T extends HTMLElement>(maxDeg = 5) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Tilt is a pointer affordance; on touch it would just fire on tap.
    if (window.matchMedia("(hover: none)").matches) return;

    function handleMove(e: MouseEvent) {
      const node = ref.current;
      if (!node) return;

      const rect = node.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      node.style.setProperty("--tilt-x", `${(0.5 - py) * maxDeg * 2}deg`);
      node.style.setProperty("--tilt-y", `${(px - 0.5) * maxDeg * 2}deg`);
      node.style.setProperty("--spot-x", `${px * 100}%`);
      node.style.setProperty("--spot-y", `${py * 100}%`);
    }

    function handleLeave() {
      const node = ref.current;
      if (!node) return;
      node.style.setProperty("--tilt-x", "0deg");
      node.style.setProperty("--tilt-y", "0deg");
    }

    el.addEventListener("mousemove", handleMove);
    el.addEventListener("mouseleave", handleLeave);
    return () => {
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", handleLeave);
    };
  }, [maxDeg]);

  return ref;
}

/** Locks body scroll while a modal is open, restoring the previous value. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
