"use client";

// The 404 with its agents at work. Loaded lazily by LostLoader, so none of this ships
// with the other pages. The agents (same cursors, colours and names as the home page's
// swarm) spawn around the 404 while it resolves, split the site map between them and
// check every page against the address that was asked for, then line up under the
// closest match. Choreography only: the matching itself is instant (see site.ts).
// Reduced motion: the finished search is shown straight away, with no agents.

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import Lost, { type LogLine, type RowState } from "./Lost";
import { SITE, closest, scores, type Match } from "./site";
import { minify } from "./styles";

const CREW = [
  { name: "links", color: "#5ab0ff" },
  { name: "seo", color: "#ffb547" },
  { name: "qa", color: "#ff7bc4" },
  { name: "review", color: "#8b7bff" },
  { name: "data", color: "#4fd1c5" },
  { name: "copy", color: "#ffe066" },
];

const SCRAMBLE_MS = 1000;
const START_MS = 650;
const STEP_MS = 240;
const FLY_MS = 380;
const GLYPHS = "#%&*/<>_=+01▓▒░";

type Target = { kind: "core" } | { kind: "row"; id: string } | { kind: "cta" };

type Info = { path: string; best: Match | null; score: Record<string, number> | null; back: boolean };

function readInfo(): Info {
  let path = window.location.pathname;
  try {
    path = decodeURI(path);
  } catch {
    // Keep the raw path if it isn't valid percent-encoding.
  }
  let back = false;
  try {
    back = window.history.length > 1 && !!document.referrer && new URL(document.referrer).origin === window.location.origin;
  } catch {
    back = false;
  }
  return { path, best: closest(path), score: scores(path), back };
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

function rowLine(id: number, who: (typeof CREW)[number], route: string, score: number | undefined): LogLine {
  return { id, who: who.name, color: who.color, text: `${route} → ${score === undefined ? "no match" : `${pct(score)} similar`}` };
}

function opening(info: Info): LogLine[] {
  return [
    { id: 0, who: "qa", color: "#ff7bc4", text: `GET ${info.path} → 404` },
    { id: 1, who: "seo", color: "#ffb547", text: `site map: ${SITE.length} pages to check` },
  ];
}

function closing(info: Info, from: number): LogLine[] {
  const b = info.best;
  return b
    ? [
        { id: from, who: "review", color: "#8b7bff", text: `closest match: ${b.route.route} (${pct(b.score)})` },
        { id: from + 1, who: "writer", color: "#2be38a", text: `wrote a way out → ${b.route.label}` },
      ]
    : [
        { id: from, who: "review", color: "#8b7bff", text: `nothing close to ${info.path}` },
        { id: from + 1, who: "writer", color: "#2be38a", text: "wrote a way out → home" },
      ];
}

function finished(info: Info, crew: typeof CREW) {
  const rows: Record<string, RowState> = {};
  const log = opening(info);
  SITE.forEach((r, i) => {
    rows[r.id] = { state: info.best?.route.id === r.id ? "best" : "checked", score: info.score?.[r.id] };
    log.push(rowLine(log.length, crew[i % crew.length], r.route, info.score?.[r.id]));
  });
  return { rows, log: [...log, ...closing(info, log.length)] };
}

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

export default function LostLive() {
  const reduced = usePrefersReducedMotion();
  const [info] = useState(readInfo);
  const [crew] = useState(() => CREW.slice(0, window.innerWidth < 720 ? 4 : 6));
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [log, setLog] = useState<LogLine[]>(() => opening(info));
  const [glyphs, setGlyphs] = useState("404");
  const [phase, setPhase] = useState<"search" | "done">("search");

  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const targets = useRef<Target[]>(crew.map(() => ({ kind: "core" })));
  const stopAt = useRef(Infinity);

  // Enter opens the closest match (unless something else has focus).
  useEffect(() => {
    const href = info.best?.route.href;
    if (!href) return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key === "Enter" && (!el || el === document.body)) window.location.assign(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [info]);

  // The timeline: scramble the 404, check every row, then pick.
  useEffect(() => {
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    if (reduced) {
      at(0, () => {
        const f = finished(info, crew);
        setRows(f.rows);
        setLog(f.log);
        setPhase("done");
      });
      return () => timers.forEach(clearTimeout);
    }

    const t0 = performance.now();
    const scramble = window.setInterval(() => {
      const t = performance.now() - t0;
      const out = "404"
        .split("")
        .map((c, i) => (t > 380 + i * 220 ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
        .join("");
      setGlyphs(out);
      if (t > SCRAMBLE_MS) window.clearInterval(scramble);
    }, 45);

    let id = 2;
    SITE.forEach((r, i) => {
      const a = i % crew.length;
      const who = crew[a];
      const t = START_MS + i * STEP_MS;
      at(t - FLY_MS, () => (targets.current[a] = { kind: "row", id: r.id }));
      at(t, () => setRows((s) => ({ ...s, [r.id]: { state: "checking", color: who.color } })));
      at(t + 200, () => {
        setRows((s) => ({ ...s, [r.id]: { state: "checked", score: info.score?.[r.id] } }));
        const line = rowLine(id++, who, r.route, info.score?.[r.id]);
        setLog((l) => [...l, line]);
      });
    });

    const end = START_MS + SITE.length * STEP_MS + 260;
    at(end, () => {
      const best = info.best?.route.id;
      if (best) setRows((s) => ({ ...s, [best]: { state: "best", score: info.best!.score } }));
      setLog((l) => [...l, ...closing(info, id)]);
      setPhase("done");
      targets.current = crew.map(() => ({ kind: "cta" }));
      stopAt.current = performance.now() + 2600;
    });

    return () => {
      timers.forEach(clearTimeout);
      window.clearInterval(scramble);
    };
  }, [reduced, info, crew]);

  // Fly the cursors. Positions go straight to the DOM; the loop stops once they settle
  // and wakes for a moment on scroll or resize.
  useEffect(() => {
    if (reduced) return;
    const pos = crew.map(() => ({ x: NaN, y: NaN }));
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const k = 1 - Math.exp(-dt / 120);
      const core = document.querySelector("[data-core]")?.getBoundingClientRect();
      const W = window.innerWidth;
      const H = window.innerHeight;
      crew.forEach((_, i) => {
        const el = nodes.current[i];
        if (!el || !core) return;
        const cx = core.left + core.width / 2;
        const cy = core.top + core.height / 2;
        let tx = cx;
        let ty = cy;
        const t = targets.current[i];
        if (t.kind === "core") {
          const ang = (i / crew.length) * Math.PI * 2 + now * 0.0014;
          const r = Math.min(core.width, 320) * 0.55;
          tx = cx + Math.cos(ang) * r;
          ty = cy + Math.sin(ang) * r * 0.5;
        } else {
          const hint = t.kind === "cta" ? document.querySelector("[data-hint]") : null;
          const target = t.kind === "row" ? document.querySelector(`[data-row="${t.id}"]`) : (hint ?? document.querySelector("[data-cta]"));
          const r = target?.getBoundingClientRect();
          if (r && t.kind === "row") {
            tx = r.right - 30 - (i % 2) * 14;
            ty = r.top + r.height * 0.6;
          } else if (r) {
            // Line up under the hint (or the button), pointing up at it.
            tx = r.left + 10 + i * 46;
            ty = (hint ? r.top + 20 : r.bottom + 2) + (i % 2) * 5;
          }
        }
        tx += Math.sin(now * 0.004 + i * 1.7) * 3;
        ty += Math.cos(now * 0.005 + i * 2.3) * 3;
        const p = pos[i];
        if (Number.isNaN(p.x)) {
          p.x = cx;
          p.y = cy;
        }
        p.x += (tx - p.x) * k;
        p.y += (ty - p.y) * k;
        const x = Math.max(4, Math.min(W - 70, p.x));
        const y = Math.max(4, Math.min(H - 30, p.y));
        el.style.transform = `translate3d(${x - 2}px, ${y - 1.5}px, 0)`;
        el.style.opacity = "1";
      });
      raf = now < stopAt.current && !document.hidden ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      stopAt.current = Math.max(stopAt.current, performance.now() + 1200);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", kick);
    window.addEventListener("scroll", kick, { passive: true });
    document.addEventListener("visibilitychange", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", kick);
      window.removeEventListener("scroll", kick);
      document.removeEventListener("visibilitychange", kick);
    };
  }, [reduced, crew]);

  const agents = reduced ? null : (
    <div className="lost-agents" aria-hidden="true">
      <style href="braunf-lost-live" precedence="default">
        {LIVE_CSS}
      </style>
      {crew.map((a, i) => (
        <div
          key={a.name}
          className="lost-agent"
          ref={(el) => {
            nodes.current[i] = el;
          }}
          style={{ "--c": a.color } as React.CSSProperties}
        >
          <Cursor color={a.color} />
          <span>{a.name}</span>
        </div>
      ))}
    </div>
  );

  return (
    <Lost
      path={info.path}
      best={phase === "done" ? info.best : null}
      rows={rows}
      log={log}
      glyphs={glyphs}
      phase={phase}
      onBack={info.back ? () => window.history.back() : null}
      agents={agents}
    />
  );
}

const LIVE_CSS = minify(`
.lost-agents { position: fixed; inset: 0; z-index: 5; pointer-events: none; overflow: hidden; }
.lost-agent { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity 0.3s; will-change: transform; }
.lost-agent svg { display: block; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.5)); }
.lost-agent span {
  position: absolute; left: 15px; top: 17px; padding: 1px 6px; border-radius: 4px;
  background: var(--c); color: #03150b; font: 700 10px/1.5 var(--mono); white-space: nowrap;
}

.lost[data-phase] .lost-radar {
  display: block; position: absolute; left: 50%; top: 50%; z-index: -1;
  width: min(620px, 92vw); aspect-ratio: 1; translate: -50% -50%; border-radius: 50%;
  background:
    conic-gradient(from 0deg, transparent 0deg, rgba(43, 227, 138, 0.22) 50deg, transparent 52deg),
    repeating-radial-gradient(circle, transparent 0 46px, rgba(43, 227, 138, 0.1) 46px 47px);
  mask-image: radial-gradient(closest-side, #000 60%, transparent);
  animation: lost-spin 1.7s linear infinite;
  opacity: 1; transition: opacity 0.9s;
}
.lost[data-phase="done"] .lost-radar { opacity: 0; }

.lost[data-phase="search"] .lost-big { text-shadow: 0 0 60px rgba(43, 227, 138, 0.45), 2px 0 rgba(255, 90, 78, 0.35), -2px 0 rgba(90, 176, 255, 0.35); }

.lost-row[data-state="checking"]::after {
  content: ""; position: absolute; inset: 0; border-radius: 6px; pointer-events: none;
  animation: lost-ping 0.5s ease-out;
}
.lost-row[data-state="best"] { animation: lost-pick 0.6s ease-out; }

.lost[data-phase="done"] [data-cta] { animation: lost-pick-btn 0.7s ease-out; }

@keyframes lost-spin { to { rotate: 360deg; } }
@keyframes lost-ping {
  from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--who) 70%, transparent); }
  to { box-shadow: 0 0 0 10px transparent; }
}
@keyframes lost-pick {
  from { box-shadow: inset 2px 0 0 var(--accent), 0 0 0 0 rgba(43, 227, 138, 0.6); }
  to { box-shadow: inset 2px 0 0 var(--accent), 0 0 0 14px transparent; }
}
@keyframes lost-pick-btn {
  from { box-shadow: 0 0 0 0 rgba(43, 227, 138, 0.7); }
  to { box-shadow: 0 0 0 16px transparent; }
}
`);
