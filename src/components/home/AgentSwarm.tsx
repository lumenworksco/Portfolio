"use client";

// The agents that write the page. The glowing orb is their core: on a first visit they
// circle it while the page is scanned. Then the page starts empty and, as each part
// scrolls into view, writer agents fly to it, select it, draw its box and type its text
// with a caret under their cursor (see writer.ts). The other agents explore whatever is
// on screen. Tour scrolls for you, Pause finishes the page at once, the orbit button
// sends everyone back to the core, and clicking empty space gathers the swarm.
// Choreography only: no model runs. Positions are written to the DOM every frame, so
// React re-renders only the toolbar, a few times a second.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CircleCheck, Orbit, Pause, Play, PenLine, RotateCcw, ScanSearch, Sparkles } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import Ball from "@/components/agent/Ball";
import { clipTo, durationOf, finish, labelOf, maskTo, tagPage, textLines, type Kind, type Line } from "./writer";

const COLORS = [
  "#ff5a4e", "#ffb547", "#ffe066", "#7ee081", "#4fd1c5", "#5ab0ff", "#8b7bff", "#d77bff", "#ff7bc4",
  "#ff8a5c", "#c8f169", "#59e3a8", "#61c3ff", "#a493ff", "#ff6f91", "#f5d76e", "#7af0e0", "#b5a1ff",
];
const NAMES = [
  "layout", "type", "copy", "a11y", "motion", "color", "perf", "grid", "seo",
  "assets", "links", "spacing", "contrast", "i18n", "data", "review", "ship", "qa",
];

type Phase = "scan" | "swarm" | "dock";

interface Job {
  el: HTMLElement;
  kind: Kind;
  lines: Line[];
  dur: number;
  start: number; // 0 while flying to it
  since: number;
}

interface Agent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  el: Element | null;
  fx: number;
  fy: number;
  next: number;
  k: number;
  seed: number;
  job: Job | null;
}

const SCAN_MS = 2600;
/** The scan line takes this long to pass down the screen during the intro. */
const SWEEP_MS = 1700;

/** A box on the first screen, outlined as the intro's scan line passes it. */
interface Wire {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: Kind;
  delay: number;
}
/** Selection boxes: one per busy writer, in the writer's colour. */
const MAX_BOXES = 4;

function Cursor({ color }: { color: string }) {
  return (
    <svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true">
      <path
        d="M2 1.5 L2 17.5 L6.6 13.4 L9.8 20.4 L12.9 19 L9.8 12.2 L16 12.2 Z"
        fill={color}
        stroke="rgba(0,0,0,0.65)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AgentSwarm() {
  const reduced = usePrefersReducedMotion();
  const [count, setCount] = useState(18);
  const [phase, setPhase] = useState<Phase>("scan");
  const [paused, setPaused] = useState(false);
  const [touring, setTouring] = useState(false);
  const [stats, setStats] = useState({ done: 0, total: 0, writing: 0 });
  const [loaderGone, setLoaderGone] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [wires, setWires] = useState<Wire[]>([]);
  const scanCount = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const carets = useRef<(HTMLDivElement | null)[]>([]);
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const phaseRef = useRef<Phase>("scan");
  const pausedRef = useRef(false);
  const summon = useRef<{ x: number; y: number; until: number } | null>(null);
  const units = useRef<HTMLElement[]>([]);
  const writing = useRef(true);
  /** Bumped by Rewrite: the writers drop what they knew and start over. */
  const generation = useRef(0);
  /** When the agents started writing, and whether the page was finished for them. */
  const startedAt = useRef(0);
  const skipped = useRef(false);
  const [doneIn, setDoneIn] = useState<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  /** Show everything at once and stop writing. */
  const finishAll = useCallback(() => {
    writing.current = false;
    skipped.current = true;
    units.current.forEach((el) => el.isConnected && !("done" in el.dataset) && finish(el));
    document.documentElement.dataset.hb = "done";
  }, []);

  // Tag the page and decide on the intro. The inline boot script (see HomePage) has
  // already hidden the unwritten page and flagged a first visit before the first paint;
  // this takes over from it. A layout effect, so coming back via a client-side link
  // doesn't flash the finished page either.
  useLayoutEffect(() => {
    (window as unknown as { __hbAlive?: boolean }).__hbAlive = true;
    const html = document.documentElement;
    const small = window.innerWidth < 720;
    setCount(small ? 9 : 18);
    if (reduced) {
      html.dataset.hb = "done";
      delete html.dataset.hbScan;
      setPhase("dock");
      setLoaderGone(true);
      return;
    }
    units.current = tagPage();
    writing.current = true;
    html.dataset.hb = "on";
    const firstVisit = html.dataset.hbScan === "1";
    try {
      sessionStorage.setItem("hb-scanned", "1");
    } catch {}
    if (!firstVisit) {
      setPhase("swarm");
      setLoaderGone(true);
      return;
    }
    html.style.overflow = "hidden";
    // The scan: outline every box on the first screen, in the place the writers will
    // fill, as a line sweeps down; the element count ticks up with it.
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const found: Wire[] = [];
    for (const el of units.current) {
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= vh || r.width < 4 || r.height < 4 || r.left > vw) continue;
      const delay = Math.round(200 + (Math.max(0, r.top) / vh) * SWEEP_MS);
      found.push({ x: r.left, y: r.top, w: r.width, h: r.height, kind: el.dataset.w as Kind, delay });
    }
    setWires(found);
    const total = units.current.length;
    const t0 = performance.now();
    let countRaf = 0;
    const countUp = (now: number) => {
      const p = Math.min(1, (now - t0) / SWEEP_MS);
      if (scanCount.current) scanCount.current.textContent = String(Math.round(total * p * p * (3 - 2 * p)));
      if (p < 1) countRaf = requestAnimationFrame(countUp);
    };
    countRaf = requestAnimationFrame(countUp);
    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        // The scanning orb flies into the agent core in the hero, then the loader goes.
        const lc = document.querySelector<HTMLElement>(".sw-loader-core");
        const core = document.querySelector<HTMLElement>("[data-core]");
        if (lc && core) {
          const a = lc.getBoundingClientRect();
          const b = core.getBoundingClientRect();
          const scale = (Math.min(b.width, b.height) * 0.8) / a.width;
          const dx = b.left + b.width / 2 - (a.left + a.width / 2);
          const dy = b.top + b.height / 2 - (a.top + a.height / 2);
          lc.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        }
        setPhase("swarm");
        html.style.overflow = "";
        timers.push(window.setTimeout(() => setLoaderGone(true), 1300));
      }, SCAN_MS),
    );
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(countRaf);
      html.style.overflow = "";
    };
  }, [reduced]);

  // Start the clock when the agents start writing.
  useEffect(() => {
    if (phase === "swarm" && !startedAt.current) startedAt.current = performance.now();
  }, [phase]);

  /** Empty the page and let the agents write it again, from the top. */
  const rewrite = useCallback(() => {
    units.current = tagPage();
    units.current.forEach((el) => delete el.dataset.done);
    document.documentElement.dataset.hb = "on";
    writing.current = true;
    skipped.current = false;
    generation.current++;
    startedAt.current = performance.now();
    setDoneIn(null);
    setStats({ done: 0, total: units.current.length, writing: 0 });
    setPaused(false);
    setTouring(false);
    setPhase("swarm");
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Remove the first-visit flag once the intro is over.
  useEffect(() => {
    if (loaderGone) delete document.documentElement.dataset.hbScan;
  }, [loaderGone]);

  // Tabbing onto something not yet written shows it at once.
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      let el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-w]:not([data-done])");
      while (el) {
        finish(el);
        el = el.parentElement?.closest<HTMLElement>("[data-w]:not([data-done])") ?? null;
      }
    };
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, []);

  // The animation loop: explorers, writers, selection boxes.
  useEffect(() => {
    if (reduced) return;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const writers = count >= 18 ? 7 : 4;
    const agents: Agent[] = Array.from({ length: count }, (_, i) => ({
      x: W() / 2 + Math.cos(i) * 40,
      y: H() / 2 + Math.sin(i) * 40,
      vx: 0,
      vy: 0,
      el: null,
      fx: 0.5,
      fy: 0.5,
      next: 0,
      k: 0.035 + Math.random() * 0.045,
      seed: Math.random() * 1000,
      job: null,
    }));
    const claimed = new Set<HTMLElement>();
    const seenAt = new Map<HTMLElement, number>();
    // Refreshed a few times a second instead of every frame: what is on screen and waiting.
    let ready: HTMLElement[] = [];
    let waiting = 0;
    let gen = generation.current;

    const explorePick = (a: Agent, now: number) => {
      const list = Array.from(document.querySelectorAll("[data-layer]")).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 16 && r.height > 10 && r.bottom > 70 && r.top < H() - 90;
      });
      if (!list.length) return;
      a.el = list[Math.floor(Math.random() * list.length)];
      a.fx = 0.12 + Math.random() * 0.76;
      a.fy = 0.2 + Math.random() * 0.6;
      a.next = now + 1300 + Math.random() * 2800;
    };

    // One pass over every unwritten element: finish what is above the screen, list what
    // is on screen in page order, and finish anything left waiting on screen too long, so
    // a fast scroller never sees an empty page.
    const sweep = (now: number) => {
      const h = H();
      const next: HTMLElement[] = [];
      let onScreen = 0;
      for (const el of units.current) {
        if ("done" in el.dataset || !el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0) {
          if (!claimed.has(el)) finish(el);
          continue;
        }
        if (r.top > h - 12) continue;
        onScreen++;
        if (claimed.has(el)) continue;
        const t0 = seenAt.get(el) ?? now;
        seenAt.set(el, t0);
        if (now - t0 > 5000) {
          finish(el);
          continue;
        }
        next.push(el);
      }
      ready = next;
      waiting = onScreen;
    };

    const nextJob = (now: number): Job | null => {
      for (let k = 0; k < ready.length; k++) {
        const el = ready[k];
        if ("done" in el.dataset || claimed.has(el) || !el.isConnected) continue;
        // Wait for a box to be drawn before typing what is inside it.
        const parent = el.parentElement?.closest<HTMLElement>("[data-w]:not([data-done])");
        if (parent) continue;
        ready.splice(k, 1);
        claimed.add(el);
        const kind = el.dataset.w as Kind;
        return { el, kind, lines: kind === "type" ? textLines(el) : [], dur: durationOf(el, kind), start: 0, since: now };
      }
      return null;
    };

    let raf = 0;
    const start = performance.now();
    let lastSweep = 0;
    const frame = (now: number) => {
      const ph = phaseRef.current;
      const t = now - start;
      if (gen !== generation.current) {
        // Rewrite: forget every claim and wait, and drop the jobs in hand.
        gen = generation.current;
        claimed.clear();
        seenAt.clear();
        ready = [];
        agents.forEach((a) => (a.job = null));
      }
      const live = ph === "swarm" && writing.current;
      if (live && now - lastSweep > 120) {
        sweep(now);
        lastSweep = now;
      }
      // Busier screens write faster.
      const speed = live ? Math.min(2.4, 1 + waiting / 12) : 1;

      agents.forEach((a, i) => {
        let tx = a.x;
        let ty = a.y;
        let snap = false;
        const caret = carets.current[i];
        let caretShown = false;

        if (ph === "scan") {
          const dir = i % 2 ? 1 : -1;
          const ang = (i / agents.length) * Math.PI * 2 + t * 0.0016 * dir;
          const r = Math.min(W(), H()) * 0.17 + 22 * Math.sin(t * 0.003 + i * 1.7);
          tx = W() / 2 + Math.cos(ang) * r;
          ty = H() / 2 - 40 + Math.sin(ang) * r * 0.9;
          a.x += (tx - a.x) * 0.2;
          a.y += (ty - a.y) * 0.2;
        } else if (ph === "dock") {
          const core = document.querySelector("[data-core]")?.getBoundingClientRect();
          if (core && core.bottom > 60 && core.top < H() - 60) {
            const cx = core.left + core.width / 2;
            const cy = core.top + core.height / 2;
            const rad = Math.min(core.width, core.height) * (0.36 + (i % 3) * 0.05);
            const ang = (i / agents.length) * Math.PI * 2 + t * 0.0009 * (i % 2 ? 1 : -1);
            tx = cx + Math.cos(ang) * rad;
            ty = cy + Math.sin(ang) * rad;
          } else {
            tx = W() - 36 - (i % 6) * 13;
            ty = H() - 120 - Math.floor(i / 6) * 13;
          }
          a.x += (tx - a.x) * 0.08;
          a.y += (ty - a.y) * 0.08;
        } else if (!pausedRef.current) {
          const sm = summon.current;
          if (sm && now > sm.until) summon.current = null;

          // Writers.
          if (i < writers && live && !a.job) a.job = nextJob(now);
          if (a.job) {
            const j = a.job;
            if (!j.el.isConnected || "done" in j.el.dataset) {
              claimed.delete(j.el);
              a.job = null;
            } else {
              const r = j.el.getBoundingClientRect();
              if (!j.start) {
                // Fly to the start corner first.
                const sx = j.kind === "type" ? r.left + (j.lines[0]?.x ?? 0) : r.left;
                const sy = j.kind === "type" ? r.top + (j.lines[0]?.y ?? 0) + (j.lines[0]?.h ?? 0) * 0.7 : r.top;
                tx = sx;
                ty = sy;
                if (Math.hypot(sx - a.x, sy - a.y) < 26 || now - j.since > 380) j.start = now;
                if (j.kind === "type") maskTo(j.el, j.lines, 0);
                else clipTo(j.el, 0);
              } else {
                const p = Math.min(1, ((now - j.start) * speed) / j.dur);
                if (j.kind === "type") {
                  j.lines = textLines(j.el);
                  const c = maskTo(j.el, j.lines, p);
                  tx = c.x + 1;
                  ty = c.y + c.h * 0.72;
                  if (caret) {
                    caret.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
                    caret.style.height = `${c.h.toFixed(0)}px`;
                    caretShown = true;
                  }
                } else {
                  const c = clipTo(j.el, p);
                  tx = c.x;
                  ty = c.y;
                }
                snap = true;
                if (p >= 1) {
                  finish(j.el);
                  claimed.delete(j.el);
                  a.job = null;
                }
              }
            }
          }

          if (!a.job) {
            if (!sm && (!a.el || now > a.next || !a.el.isConnected)) explorePick(a, now);
            if (sm) {
              const ang = (i / agents.length) * Math.PI * 2 + t * 0.003;
              tx = sm.x + Math.cos(ang) * (26 + (i % 3) * 12);
              ty = sm.y + Math.sin(ang) * (26 + (i % 3) * 12);
            } else if (a.el) {
              const r = a.el.getBoundingClientRect();
              if (r.bottom < 40 || r.top > H() - 60) explorePick(a, now);
              tx = r.left + a.fx * r.width;
              ty = r.top + a.fy * r.height;
            }
          }

          if (snap) {
            a.x += (tx - a.x) * 0.55;
            a.y += (ty - a.y) * 0.55;
            a.vx = 0;
            a.vy = 0;
          } else {
            const kk = a.job ? 0.16 : a.k;
            const ax = (tx - a.x) * kk * 0.9;
            const ay = (ty - a.y) * kk * 0.9;
            a.vx = (a.vx + ax) * 0.82;
            a.vy = (a.vy + ay) * 0.82;
            a.x += a.vx + (a.job ? 0 : Math.sin(t * 0.0021 + a.seed) * 0.35);
            a.y += a.vy + (a.job ? 0 : Math.cos(t * 0.0017 + a.seed) * 0.35);
          }
        }
        const n = nodes.current[i];
        if (n) n.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
        if (caret) caret.style.opacity = caretShown ? "1" : "0";
      });

      // Selection boxes around what the first few writers are working on.
      const busy = agents.map((a, i) => ({ a, i })).filter(({ a }) => a.job && a.job.start);
      for (let b = 0; b < MAX_BOXES; b++) {
        const box = boxes.current[b];
        if (!box) continue;
        const w = busy[b];
        if (!w || ph !== "swarm" || pausedRef.current) {
          box.style.opacity = "0";
          continue;
        }
        const el = w.a.job!.el;
        const r = el.getBoundingClientRect();
        box.style.opacity = "1";
        box.style.setProperty("--sel", COLORS[w.i % COLORS.length]);
        box.style.transform = `translate3d(${r.left - 4}px, ${r.top - 4}px, 0)`;
        box.style.width = `${r.width + 8}px`;
        box.style.height = `${r.height + 8}px`;
        const size = box.querySelector<HTMLElement>(".sw-box-size");
        const name = box.querySelector<HTMLElement>(".sw-box-name");
        if (size) size.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
        if (name) name.textContent = `${NAMES[w.i % NAMES.length]} → ${labelOf(el)}`;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const tick = window.setInterval(() => {
      const live = units.current.filter((el) => el.isConnected);
      const total = live.length;
      const done = live.filter((el) => "done" in el.dataset).length;
      setStats({ done, total, writing: agents.filter((a) => a.job).length });
    }, 250);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
      // Leave nothing half-written if the swarm goes away.
      agents.forEach((a) => a.job && finish(a.job.el));
    };
  }, [count, reduced]);

  // Click anywhere that isn't a control: the swarm gathers around the click for a moment.
  useEffect(() => {
    if (reduced) return;
    let id = 0;
    const onDown = (e: PointerEvent) => {
      if (phaseRef.current !== "swarm" || pausedRef.current) return;
      if ((e.target as HTMLElement).closest("a, button, input, [role=tab], [data-overlay]")) return;
      summon.current = { x: e.clientX, y: e.clientY, until: performance.now() + 1600 };
      const r = { id: id++, x: e.clientX, y: e.clientY };
      setRipples((rs) => [...rs.slice(-3), r]);
      window.setTimeout(() => setRipples((rs) => rs.filter((x) => x.id !== r.id)), 900);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [reduced]);

  // Tour: scroll slowly so the agents can write as they go. Any wheel, touch or key stops it.
  useEffect(() => {
    if (!touring) return;
    let raf = 0;
    let last = performance.now();
    const stop = () => setTouring(false);
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      window.scrollBy(0, dt * 0.14);
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        setTouring(false);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [touring]);

  // On a phone the toolbar would cover the last lines of whatever is being read: it
  // tucks away while scrolling down and comes back on the way up, at the top and at
  // the end of the page. The CSS only acts on it at phone widths, and never mid-tour.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 80;
      if (touring || y < 120 || atEnd || y < last - 6) delete el.dataset.tuck;
      else if (y > last + 6) el.dataset.tuck = "";
      if (Math.abs(y - last) > 6) last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      delete el.dataset.tuck;
    };
  }, [touring]);

  const allDone = stats.total > 0 && stats.done >= stats.total;

  // How long the agents took, unless the page was finished for them.
  useEffect(() => {
    if (allDone && doneIn === null && !skipped.current && startedAt.current)
      setDoneIn(Math.round((performance.now() - startedAt.current) / 1000));
  }, [allDone, doneIn]);
  const took = doneIn === null ? "" : ` in ${Math.floor(doneIn / 60)}:${String(doneIn % 60).padStart(2, "0")}`;
  const status =
    phase === "scan"
      ? "Scanning page…"
      : phase === "dock"
        ? "At the core"
        : paused
          ? "Paused"
          : touring
            ? "Touring"
            : stats.writing
              ? `Writing · ${stats.writing} agents`
              : allDone
                ? `Page written${took}`
                : "Waiting for you to scroll";

  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <>
      {!loaderGone && (
        <div className="sw-loader" data-out={phase !== "scan" || undefined} aria-hidden="true">
          <div className="sw-wire" style={{ "--sweep": `${SWEEP_MS}ms` } as React.CSSProperties}>
            {wires.map((w, k) => (
              <i
                key={k}
                data-k={w.kind}
                style={{
                  left: w.x,
                  top: w.y,
                  width: w.w,
                  height: w.h,
                  animationDelay: `${w.delay}ms`,
                }}
              />
            ))}
            <span className="sw-scanline" />
          </div>
          <div className="sw-loader-core">
            <Ball className="sw-loader-orb" />
          </div>
          <p className="sw-loader-text">
            Scanning page
            <span>
              {" · "}
              <b ref={scanCount}>0</b> elements to write
            </span>
          </p>
        </div>
      )}

      <div className="sw-layer" aria-hidden="true" hidden={reduced}>
        {Array.from({ length: MAX_BOXES }, (_, b) => (
          <div
            key={b}
            className="sw-box"
            ref={(n) => {
              boxes.current[b] = n;
            }}
          >
            <i data-c="tl" />
            <i data-c="tr" />
            <i data-c="bl" />
            <i data-c="br" />
            <span className="sw-box-name" />
            <span className="sw-box-size" />
          </div>
        ))}
        {ripples.map((r) => (
          <span key={r.id} className="sw-ripple" style={{ left: r.x, top: r.y }} />
        ))}
        {Array.from({ length: count }, (_, i) => (
          <div
            key={`c${i}`}
            className="sw-caret"
            style={{ background: COLORS[i % COLORS.length] }}
            ref={(n) => {
              carets.current[i] = n;
            }}
          />
        ))}
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className="sw-agent"
            ref={(n) => {
              nodes.current[i] = n;
            }}
          >
            <Cursor color={COLORS[i % COLORS.length]} />
            {i % 6 === 0 && (
              <span className="sw-tag" style={{ background: COLORS[i % COLORS.length] }}>
                {NAMES[i % NAMES.length]}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="sw-bar" role="toolbar" aria-label="Agent swarm" ref={bar}>
        <div className="sw-avatars" aria-hidden="true">
          {COLORS.slice(0, 4).map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
        </div>
        <span className="sw-count">
          <b>{count}</b> agents
        </span>
        <span className="sw-sep" />
        {stats.total > 0 && (
          <span className="sw-count">
            <b>{stats.done}</b> / {stats.total} written
          </span>
        )}
        <span className="sw-progress" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </span>
        <span className="sw-status" aria-live="polite">
          {phase === "scan" ? (
            <ScanSearch size={13} />
          ) : paused ? (
            <Pause size={13} />
          ) : phase === "dock" ? (
            <Orbit size={13} />
          ) : stats.writing ? (
            <PenLine size={13} />
          ) : allDone ? (
            <CircleCheck size={13} />
          ) : (
            <Sparkles size={13} />
          )}
          {status}
        </span>
        {allDone && !touring ? (
          <button
            type="button"
            className="sw-tour"
            onClick={rewrite}
            aria-label="Rewrite: empty the page and let the agents write it again"
            title="Empty the page and write it again"
          >
            <RotateCcw size={12} aria-hidden="true" /> Rewrite
          </button>
        ) : (
          <button
            type="button"
            className="sw-tour"
            data-invite={(phase === "swarm" && !touring && !paused) || undefined}
            onClick={() => {
              if (phase === "dock") setPhase("swarm");
              setPaused(false);
              setTouring((t) => !t);
            }}
            aria-pressed={touring}
            disabled={phase === "scan"}
          >
            {touring ? "Stop tour" : "Tour"}
          </button>
        )}
        <button
          type="button"
          className="sw-icon"
          onClick={() => {
            if (!paused) finishAll();
            setPaused((p) => !p);
          }}
          aria-label={paused ? "Resume the agents" : "Pause the agents and show the whole page"}
          title={paused ? "Resume" : "Pause and show everything"}
          disabled={phase !== "swarm"}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
        <button
          type="button"
          className="sw-icon"
          onClick={() => {
            if (phase !== "dock") finishAll();
            setPhase((p) => (p === "dock" ? "swarm" : "dock"));
            setPaused(false);
          }}
          aria-label={phase === "dock" ? "Release the agents" : "Return the agents to the core"}
          title={phase === "dock" ? "Release the agents" : "Return to core"}
          aria-pressed={phase === "dock"}
          disabled={phase === "scan"}
        >
          <Orbit size={14} />
        </button>
      </div>
    </>
  );
}
