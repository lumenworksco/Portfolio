"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// Reveals text character by character, like the agents typing on the home page.
// With reduced motion it shows everything at once.
export function TypewriterText({
  segments,
  speedMs = 22,
  startDelay = 0,
}: {
  segments: { text: string; style?: React.CSSProperties }[];
  speedMs?: number;
  startDelay?: number;
}) {
  const fullLength = segments.reduce((n, s) => n + s.text.length, 0);
  const [count, setCount] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    let cancelled = false;
    const startTime = performance.now() + startDelay;
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      if (elapsed >= 0) {
        const n = Math.min(fullLength, Math.floor(elapsed / speedMs));
        setCount(n);
        if (n >= fullLength) return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [fullLength, speedMs, startDelay, reducedMotion]);

  const displayCount = reducedMotion ? fullLength : count;

  return (
    <>
      {segments.map((seg, i) => {
        const startOffset = segments.slice(0, i).reduce((n, s) => n + s.text.length, 0);
        const take = Math.max(0, Math.min(seg.text.length, displayCount - startOffset));
        return (
          <span key={i} style={seg.style}>
            {seg.text.slice(0, take)}
          </span>
        );
      })}
    </>
  );
}
