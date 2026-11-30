"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import Ball from "@/components/agent/Ball";
import { CHAPTERS, type LifeItem } from "@/data/lifeChapters";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// Clicking the agent core on the home page opens this: the glass orb, full screen,
// with seven chapters of my life. It used to be its own page at /orb (now a redirect
// to /#chapters, which opens this straight away).

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const rgb = (v: number[]) => `rgb(${v.map((x) => Math.round(x * 255)).join(" ")})`;

const EASE = "cubic-bezier(0.65, 0, 0.25, 1)";

/**
 * The transform that puts `orb` (the chapters' ball) exactly over the ball in the home
 * page's agent core, or null when the core is off screen. Both balls draw their sphere
 * at the same share of a square canvas, so matching the boxes matches the spheres.
 */
function fromCore(orb: HTMLElement): string | null {
  const src = document.querySelector("[data-core] canvas")?.getBoundingClientRect();
  if (!src || !src.width || src.bottom < 0 || src.top > window.innerHeight) return null;
  const dst = orb.getBoundingClientRect();
  if (!dst.width || !orb.offsetWidth) return null;
  const k = dst.width / orb.offsetWidth; // the scale the wrapper puts on the orb
  const dx = (src.left + src.width / 2 - (dst.left + dst.width / 2)) / k;
  const dy = (src.top + src.height / 2 - (dst.top + dst.height / 2)) / k;
  return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(src.width / dst.width).toFixed(4)})`;
}

function ItemLink({ item }: { item: LifeItem }) {
  if (!item.href) return null;
  const inner = (
    <>
      {item.linkLabel ?? "Open"}
      <ArrowUpRight size={13} aria-hidden="true" />
    </>
  );
  if (item.external || item.href.startsWith("mailto:")) {
    return (
      <a
        href={item.href}
        className="life-link"
        {...(item.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link href={item.href} className="life-link">
      {inner}
    </Link>
  );
}

export default function OrbChapters({ onClose }: { onClose: () => void }) {
  const [idx, setIdx] = useState(0);
  const panelRef = useRef<HTMLElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const chapter = CHAPTERS[idx];
  const palette = chapter.palette;

  const goTo = useCallback((i: number) => setIdx((i + CHAPTERS.length) % CHAPTERS.length), []);

  // The orb leaves the agent core: it starts exactly over the core's ball and flies to
  // its place beside the chapters. Closing sends it back while the overlay fades.
  useLayoutEffect(() => {
    const orb = orbRef.current;
    if (!orb || reduced) return;
    const from = fromCore(orb);
    const flight = orb.animate(
      from
        ? [{ transform: from }, { transform: "none" }]
        : [
            { transform: "scale(0.7)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
      { duration: from ? 1000 : 900, easing: from ? EASE : "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => flight.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on opening
  }, []);
  const close = useCallback(() => {
    const orb = orbRef.current;
    const to = orb && !reduced ? fromCore(orb) : null;
    if (orb && to) orb.animate([{ transform: "none" }, { transform: to }], { duration: 450, easing: EASE, fill: "forwards" });
    onClose();
  }, [onClose, reduced]);

  // Arrow keys browse, Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") goTo(idx + 1);
      else if (e.key === "ArrowLeft") goTo(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, goTo, close]);

  // Hold the page still underneath and bring keyboard focus into the chapter.
  useEffect(() => {
    const body = document.body;
    const prev = body.style.overflow;
    body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      body.style.overflow = prev;
    };
  }, []);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Seven chapters of my life"
      className="life-stage"
      data-overlay=""
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      style={
        {
          "--c1": rgb(palette.blue),
          "--c2": rgb(palette.lav),
          "--c3": rgb(palette.peach),
        } as React.CSSProperties
      }
    >
      <p className="sr-only" role="status" aria-live="polite">
        {`Chapter ${idx + 1} of ${CHAPTERS.length}: ${chapter.title}`}
      </p>

      {/* Slow aurora light, tinted by the chapter */}
      <div aria-hidden="true" className="life-aurora life-aurora-a" />
      <div aria-hidden="true" className="life-aurora life-aurora-b" />
      <div aria-hidden="true" className="life-aurora life-aurora-c" />

      {/* Where the orb lives on the home page, in the same mono as its card. */}
      <p className="life-tag" aria-hidden="true">
        <i /> CORE_01 <span>{"// Chapters"}</span>
      </p>

      {/* The orb, tucked to the side. Clicking it turns the page. */}
      <div className="life-orb-wrap">
        <div className="life-orb" ref={orbRef}>
          <Ball className="absolute inset-0" palette={palette} />
          <button type="button" onClick={() => goTo(idx + 1)} className="life-orb-hit" aria-label="Next chapter" />
        </div>
      </div>
      <p className="life-hint" aria-hidden="true">
        Click the orb · <kbd>←</kbd> <kbd>→</kbd> to browse
      </p>

      <motion.aside
        ref={panelRef}
        tabIndex={-1}
        aria-label={`Chapter ${idx + 1}: ${chapter.title}`}
        className="life-panel"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="life-scroll">
          <AnimatePresence mode="wait">
            <motion.div
              key={chapter.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <p className="life-kicker">
                {String(idx + 1).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")} · {chapter.period}
              </p>
              <h2 className="life-title">{chapter.title}</h2>
              <p className="life-blurb">{chapter.blurb}</p>
              <ul className="life-items">
                {chapter.items.map((item, i) => (
                  <motion.li
                    key={item.title}
                    className="life-card"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.12 + i * 0.07, ease: "easeOut" }}
                  >
                    <div className="life-card-head">
                      <h3>{item.title}</h3>
                      {item.meta && <span>{item.meta}</span>}
                    </div>
                    <p>{item.text}</p>
                    <ItemLink item={item} />
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.aside>

      <nav aria-label="Chapters" className="life-nav">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => goTo(i)}
            aria-current={i === idx ? "true" : undefined}
            className="life-nav-btn"
          >
            {c.label}
          </button>
        ))}
      </nav>

      {/* Film grain: also hides any gradient banding */}
      <div aria-hidden="true" className="life-grain" style={{ backgroundImage: GRAIN }} />

      <button type="button" onClick={close} className="life-close" aria-label="Close chapters (Escape)">
        <X size={14} aria-hidden="true" /> Close <kbd aria-hidden="true">Esc</kbd>
      </button>
    </motion.div>
  );
}
