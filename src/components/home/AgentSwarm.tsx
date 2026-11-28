"use client";

// A swarm of agent cursors that "works on" the page. On first load they circle the centre
// while the page is scanned, then fly out and land on elements marked with data-layer.
// The lead agent draws a selection box with the element's size, and the toolbar counts
// the layers visited. Tour scrolls the page for you; Dock parks the agents in a corner.
// Purely decorative choreography: no model is running. Positions are written straight to
// the DOM every frame, so React only re-renders the toolbar a few times a second.

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, PanelBottomClose, ScanSearch, Sparkles } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const COLORS = [
  "#ff5a4e", "#ffb547", "#ffe066", "#7ee081", "#4fd1c5", "#5ab0ff", "#8b7bff", "#d77bff", "#ff7bc4",
  "#ff8a5c", "#c8f169", "#59e3a8", "#61c3ff", "#a493ff", "#ff6f91", "#f5d76e", "#7af0e0", "#b5a1ff",
];
const NAMES = [
  "layout", "type", "copy", "a11y", "motion", "color", "perf", "grid", "seo",
  "assets", "links", "spacing", "contrast", "i18n", "data", "review", "ship", "qa",
];

type Phase = "scan" | "swarm" | "dock";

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
}

const SCAN_MS = 2600;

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
  const [layers, setLayers] = useState({ seen: 0, total: 0 });
  const [loaderGone, setLoaderGone] = useState(false);

  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const boxLabel = useRef<HTMLSpanElement>(null);
  const boxName = useRef<HTMLSpanElement>(null);
  const phaseRef = useRef<Phase>("scan");
  const pausedRef = useRef(false);
  const visited = useRef(new Set<Element>());

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Fewer agents on small screens; skip the loader for reduced motion or a repeat visit.
  useEffect(() => {
    const small = window.innerWidth < 720;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the window on mount
    setCount(small ? 9 : 18);
    let seen = false;
    try {
      seen = sessionStorage.getItem("hb-scanned") === "1";
      sessionStorage.setItem("hb-scanned", "1");
    } catch {}
    if (reduced) {
      setPhase("dock");
      setLoaderGone(true);
      return;
    }
    if (seen) {
      setPhase("swarm");
      setLoaderGone(true);
      return;
    }
    document.documentElement.style.overflow = "hidden";
    const t = window.setTimeout(() => {
      setPhase("swarm");
      document.documentElement.style.overflow = "";
      window.setTimeout(() => setLoaderGone(true), 700);
    }, SCAN_MS);
    return () => {
      window.clearTimeout(t);
      document.documentElement.style.overflow = "";
    };
  }, [reduced]);

  // The animation loop.
  useEffect(() => {
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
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
    }));

    const candidates = () =>
      Array.from(document.querySelectorAll("[data-layer]")).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 16 && r.height > 10 && r.bottom > 70 && r.top < H() - 90;
      });

    const pick = (a: Agent, now: number) => {
      const list = candidates();
      if (!list.length) return;
      const fresh = list.filter((el) => !visited.current.has(el));
      const pool = fresh.length && Math.random() < 0.65 ? fresh : list;
      const el = pool[Math.floor(Math.random() * pool.length)];
      a.el = el;
      a.fx = 0.12 + Math.random() * 0.76;
      a.fy = 0.2 + Math.random() * 0.6;
      a.next = now + 1300 + Math.random() * 2800;
      if (!visited.current.has(el)) {
        visited.current.add(el);
        (el as HTMLElement).dataset.touched = "";
        window.setTimeout(() => delete (el as HTMLElement).dataset.touched, 900);
      }
    };

    let raf = 0;
    let start = performance.now();
    const frame = (now: number) => {
      const ph = phaseRef.current;
      const t = now - start;
      agents.forEach((a, i) => {
        let tx = a.x;
        let ty = a.y;
        if (ph === "scan") {
          const dir = i % 2 ? 1 : -1;
          const ang = (i / agents.length) * Math.PI * 2 + t * 0.0016 * dir;
          const r = 70 + 26 * Math.sin(t * 0.003 + i * 1.7);
          tx = W() / 2 + Math.cos(ang) * r;
          ty = H() / 2 - 20 + Math.sin(ang) * r * 0.9;
          a.x += (tx - a.x) * 0.2;
          a.y += (ty - a.y) * 0.2;
        } else if (ph === "dock") {
          tx = W() - 36 - (i % 6) * 13;
          ty = H() - 120 - Math.floor(i / 6) * 13;
          a.x += (tx - a.x) * 0.08;
          a.y += (ty - a.y) * 0.08;
        } else if (!pausedRef.current) {
          if (!a.el || now > a.next || !a.el.isConnected) pick(a, now);
          if (a.el) {
            const r = a.el.getBoundingClientRect();
            if (r.bottom < 40 || r.top > H() - 60) pick(a, now);
            tx = r.left + a.fx * r.width;
            ty = r.top + a.fy * r.height;
          }
          // Spring toward the target with a little drift so the swarm never looks frozen.
          const ax = (tx - a.x) * a.k * 0.9;
          const ay = (ty - a.y) * a.k * 0.9;
          a.vx = (a.vx + ax) * 0.82;
          a.vy = (a.vy + ay) * 0.82;
          a.x += a.vx + Math.sin(t * 0.0021 + a.seed) * 0.35;
          a.y += a.vy + Math.cos(t * 0.0017 + a.seed) * 0.35;
        }
        const n = nodes.current[i];
        if (n) n.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
      });

      // Selection box follows the lead agent's element once it has arrived.
      const lead = agents[0];
      const box = boxRef.current;
      if (box) {
        const el = lead?.el;
        const show = ph === "swarm" && !!el;
        if (show && el) {
          const r = el.getBoundingClientRect();
          const near = Math.hypot(lead.x - (r.left + lead.fx * r.width), lead.y - (r.top + lead.fy * r.height)) < 60;
          box.style.opacity = near ? "1" : "0";
          box.style.transform = `translate3d(${r.left - 4}px, ${r.top - 4}px, 0)`;
          box.style.width = `${r.width + 8}px`;
          box.style.height = `${r.height + 8}px`;
          if (boxLabel.current) boxLabel.current.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
          if (boxName.current) boxName.current.textContent = (el as HTMLElement).dataset.layer || "layer";
        } else {
          box.style.opacity = "0";
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const tick = window.setInterval(() => {
      setLayers({ seen: visited.current.size, total: document.querySelectorAll("[data-layer]").length });
    }, 300);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
      start = 0;
    };
  }, [count]);

  // Tour: scroll the page slowly; any wheel, touch or key from the visitor takes over again.
  useEffect(() => {
    if (!touring) return;
    let raf = 0;
    let last = performance.now();
    const stop = () => setTouring(false);
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      window.scrollBy(0, dt * 0.16);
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

  const status =
    phase === "scan" ? "Scanning page…" : touring ? "Touring" : phase === "dock" ? "Docked" : paused ? "Paused" : "Exploring";

  const toggleDock = useCallback(() => {
    setPhase((p) => (p === "dock" ? "swarm" : "dock"));
    setPaused(false);
  }, []);

  const pct = layers.total ? Math.round((layers.seen / layers.total) * 100) : 0;

  return (
    <>
      {!loaderGone && (
        <div className="sw-loader" data-out={phase !== "scan" || undefined} aria-hidden="true">
          <div className="sw-loader-core">FB</div>
        </div>
      )}

      <div className="sw-layer" aria-hidden="true">
        <div className="sw-box" ref={boxRef}>
          <i data-c="tl" />
          <i data-c="tr" />
          <i data-c="bl" />
          <i data-c="br" />
          <span className="sw-box-name" ref={boxName} />
          <span className="sw-box-size" ref={boxLabel} />
        </div>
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

      <div className="sw-bar" role="toolbar" aria-label="Agent swarm">
        <div className="sw-avatars" aria-hidden="true">
          {COLORS.slice(0, 4).map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
        </div>
        <span className="sw-count">
          <b>{count}</b> agents
        </span>
        <span className="sw-sep" />
        <span className="sw-count">
          <b>{layers.seen}</b> / {layers.total} layers
        </span>
        <span className="sw-progress" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </span>
        <span className="sw-status" aria-live="polite">
          {phase === "scan" ? <ScanSearch size={13} /> : <Sparkles size={13} />}
          {status}
        </span>
        <button
          type="button"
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
        <button
          type="button"
          className="sw-icon"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume agents" : "Pause agents"}
          disabled={phase !== "swarm"}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
        <button
          type="button"
          className="sw-icon"
          onClick={toggleDock}
          aria-label={phase === "dock" ? "Release agents" : "Dock agents"}
          aria-pressed={phase === "dock"}
          disabled={phase === "scan"}
        >
          <PanelBottomClose size={14} />
        </button>
      </div>
    </>
  );
}
