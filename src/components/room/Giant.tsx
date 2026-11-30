"use client";

import { useLayoutEffect, useRef } from "react";

// The outlined giant word at the top of a room. It spans the column exactly: once the
// display font has loaded, it measures its own width in em and sets --fit, which the
// CSS divides the column width by. `fit` is the starting guess used before that.
export default function Giant({ children, label, fit }: { children: React.ReactNode; label: string; fit: number }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size > 0) el.style.setProperty("--fit", (el.scrollWidth / size).toFixed(3));
    };
    measure();
    document.fonts?.ready.then(measure);
  }, []);

  return (
    <h1 ref={ref} className="rm-giant" style={{ ["--fit" as string]: fit }} aria-label={label}>
      {children}
    </h1>
  );
}
