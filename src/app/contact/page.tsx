"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ArrowRight, Copy, Check } from "lucide-react";
import RoomShell from "@/components/room/RoomShell";
import Giant from "@/components/room/Giant";
import { TypewriterText } from "@/components/room/Typewriter";
import ChiptuneMusic from "@/components/ui/ChiptuneMusic";
import { useMusicPref } from "@/lib/musicPref";
import { playHoverBlip, playConfirmChime } from "@/lib/uiSfx";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const EMAIL = "contact@braunf.com";
const LOG_TEXT = "Open to internships, research collaborations and good conversations.";
const LOG_CTA = "Pick a channel.";

type CopyState = "idle" | "done" | "failed";

/** The Clipboard API needs a secure context (https or localhost). Elsewhere, such as the
 *  dev server opened over the local network, fall back to a hidden textarea, then put
 *  focus back where it was. */
async function writeClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const previous = document.activeElement as HTMLElement | null;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  Object.assign(ta.style, { position: "fixed", top: "0", left: "0", opacity: "0" });
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  previous?.focus();
  if (!ok) throw new Error("Copy was refused");
}

const CHANNELS = [
  { id: "email", n: "01", label: "Email", value: EMAIL, href: `mailto:${EMAIL}`, external: false, color: "#ff5a4e" },
  { id: "linkedin", n: "02", label: "LinkedIn", value: "in/braunflorian25", href: "https://www.linkedin.com/in/braunflorian25/", external: true, color: "#5cc2ee" },
  { id: "github", n: "03", label: "GitHub", value: "lumenworksco", href: "https://github.com/lumenworksco", external: true, color: "#6fdc7a" },
  { id: "huggingface", n: "04", label: "Hugging Face", value: "hf.co/iPwnds", href: "https://huggingface.co/iPwnds", external: true, color: "#ffd21e" },
];

const SITES = [
  { label: "Personal Projects", href: "https://projects.braunf.com", color: "#ff8a3d" },
  { label: "Research", href: "https://research.braunf.com", color: "#f06ea0" },
  { label: "CalmCampus", href: "https://calmcampus.app", color: "#6fdc7a" },
  { label: "DataCamp", href: "https://data.braunf.com", color: "#5cc2ee" },
];

// The agents who wire the channels up, in the home page's cursor colours.
const AGENTS = [
  { name: "links", color: "#5ab0ff" },
  { name: "data", color: "#ffb547" },
  { name: "ship", color: "#d77bff" },
  { name: "qa", color: "#4fd1c5" },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

// ── Network map: a generated retro landmass with the channels as towns ────────
const GW = 40;
const GH = 30;
const CELL = 10;
const NODES: Record<string, { x: number; y: number }> = {
  email: { x: 9, y: 9 },
  linkedin: { x: 24, y: 17 },
  github: { x: 31, y: 7 },
  huggingface: { x: 33, y: 22 },
};
const YOU = { x: 15, y: 24 };

// Each channel has its own trace out of YOU (left, right, up, down), so none of them cross.
const ROUTES: Record<string, { x: number; y: number }[]> = {
  email: [YOU, { x: 9, y: 24 }, NODES.email],
  linkedin: [YOU, { x: 24, y: 24 }, NODES.linkedin],
  github: [YOU, { x: 15, y: 12 }, { x: 31, y: 12 }, NODES.github],
  huggingface: [YOU, { x: 15, y: 27 }, { x: 33, y: 27 }, NODES.huggingface],
};
const px = (c: number) => c * CELL + CELL / 2;
const routePath = (id: string) => ROUTES[id].map((p, i) => `${i ? "L" : "M"}${px(p.x)} ${px(p.y)}`).join(" ");
const routeCells = (id: string) =>
  ROUTES[id].slice(1).reduce((n, p, i) => n + Math.abs(p.x - ROUTES[id][i].x) + Math.abs(p.y - ROUTES[id][i].y), 0);

function makeLand() {
  let seed = 11;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  let g = Array.from({ length: GH }, () => Array.from({ length: GW }, () => (rand() < 0.5 ? 1 : 0)));
  for (let pass = 0; pass < 4; pass++) {
    g = g.map((row, y) =>
      row.map((_, x) => {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy,
              xx = x + dx;
            n += yy >= 0 && yy < GH && xx >= 0 && xx < GW ? g[yy][xx] : 0;
          }
        return n >= 5 ? 1 : 0;
      }),
    );
  }
  [...Object.values(NODES), YOU].forEach((p) => {
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        if ((x - p.x) ** 2 + (y - p.y) ** 2 <= 9) g[y][x] = 1;
      }
  });
  // keep the outer ring as sea
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (x < 1 || y < 1 || x >= GW - 1 || y >= GH - 1) g[y][x] = 0;
  return g;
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

/** One packet fired down the email trace when the address is copied. */
function Burst() {
  const ref = useRef<SVGAnimateMotionElement>(null);
  useLayoutEffect(() => {
    ref.current?.beginElement();
  }, []);
  return (
    <g className="ct-burst">
      <rect x={-4} y={-4} width={8} height={8} fill="#f7f4e3" stroke="#1c1c1c" strokeWidth={1.5}>
        <animateMotion ref={ref} dur="0.7s" begin="indefinite" fill="freeze" path={routePath("email")} />
      </rect>
    </g>
  );
}

function NetworkMap({
  active,
  setActive,
  wired,
  reduced,
  burst,
  copyState,
  nodeRefs,
  mapRef,
}: {
  active: string | null;
  setActive: (id: string | null) => void;
  wired: Set<string>;
  reduced: boolean;
  burst: number;
  copyState: CopyState;
  nodeRefs: React.RefObject<(Element | null)[]>;
  mapRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [cell, setCell] = useState<{ x: number; y: number } | null>(null);

  // The land is drawn once; it rises outward from YOU when the map comes into view.
  const land = useMemo(() => {
    const g = makeLand();
    const out: React.ReactNode[] = [];
    g.forEach((row, y) =>
      row.forEach((v, x) => {
        if (!v) return;
        const shore = !g[y - 1]?.[x] || !g[y + 1]?.[x] || !row[x - 1] || !row[x + 1];
        const d = Math.hypot(x - YOU.x, y - YOU.y);
        out.push(
          <rect
            key={`${x}-${y}`}
            x={x * CELL + 0.5}
            y={y * CELL + 0.5}
            width={CELL - 1}
            height={CELL - 1}
            className="ct-cell"
            style={{ animationDelay: `${Math.round(d * 16)}ms` }}
            fill={shore ? "#7fc15a" : "#5aa845"}
          />,
        );
      }),
    );
    return out;
  }, []);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * GW);
    const y = Math.floor(((e.clientY - r.top) / r.height) * GH);
    if (x < 0 || y < 0 || x >= GW || y >= GH) return;
    if (!cell || cell.x !== x || cell.y !== y) setCell({ x, y });
  };

  const hovered = CHANNELS.find((c) => c.id === active);

  return (
    <div className="ct-map" ref={mapRef} data-state="sleep">
      <div className="ct-map-bar">
        <span>
          <span className="ct-map-name">POKéNAV</span>
          <span className="ct-map-xy" aria-hidden="true">
            {cell ? `x${String(cell.x).padStart(2, "0")} y${String(cell.y).padStart(2, "0")}` : ""}
          </span>
        </span>
        <span className="ct-map-live">
          <i aria-hidden="true" /> Town map
        </span>
      </div>
      <div className="ct-map-screen">
        <svg
          viewBox={`0 0 ${GW * CELL} ${GH * CELL}`}
          className="ct-map-svg"
          role="group"
          aria-label={`Map with ${CHANNELS.map((c) => c.label).join(", ")} as towns, each wired to you`}
          onPointerMove={onMove}
          onPointerLeave={() => setCell(null)}
        >
          <defs>
            <radialGradient id="ct-sweep" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            {CHANNELS.map((c) => (
              <mask key={c.id} id={`ct-m-${c.id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={GW * CELL} height={GH * CELL}>
                <path d={routePath(c.id)} className="ct-trace-mask" pathLength={1} data-wired={wired.has(c.id) || active === c.id || undefined} />
              </mask>
            ))}
          </defs>
          {Array.from({ length: GH }, (_, y) => (
            <rect key={y} x={0} y={y * CELL} width={GW * CELL} height={CELL} fill={y % 2 ? "#2f74bd" : "#2b6cb0"} />
          ))}
          {land}
          {cell && <rect x={cell.x * CELL} y={cell.y * CELL} width={CELL} height={CELL} className="ct-hover-cell" />}
          <circle cx={px(YOU.x)} cy={px(YOU.y)} r={150} fill="url(#ct-sweep)" className="ct-ping" />

          {CHANNELS.map((c) => {
            const d = routePath(c.id);
            const on = wired.has(c.id);
            const dur = routeCells(c.id) * 0.075;
            return (
              <g key={c.id} className="ct-route" data-wired={on || undefined} data-on={active === c.id || undefined} data-dim={(active && active !== c.id) || undefined}>
                <path d={d} className="ct-trace-base" />
                <g mask={`url(#ct-m-${c.id})`}>
                  <path d={d} className="ct-trace-case" />
                  <path d={d} className="ct-trace" />
                </g>
                {on && !reduced && (
                  <g className="ct-packets">
                    {[0, 1, 2].map((k) => (
                      <rect key={k} x={-3} y={-3} width={6} height={6} fill={c.color} stroke="#1c1c1c" strokeWidth={1.2}>
                        <animateMotion dur={`${dur}s`} begin={`${(-k * dur) / 3}s`} repeatCount="indefinite" path={d} />
                      </rect>
                    ))}
                    <rect x={-2} y={-2} width={4} height={4} fill="#f7f4e3" stroke="#1c1c1c" strokeWidth={1}>
                      <animateMotion dur={`${dur * 1.3}s`} begin="-0.4s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear" path={d} />
                    </rect>
                  </g>
                )}
              </g>
            );
          })}
          {burst > 0 && !reduced && <Burst key={burst} />}

          {CHANNELS.map((c, i) => {
            const n = NODES[c.id];
            const on = active === c.id;
            const x = px(n.x),
              y = px(n.y);
            return (
              <a
                key={c.id}
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                aria-label={`${c.label}: ${c.value}`}
                onMouseEnter={() => setActive(c.id)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(c.id)}
                onBlur={() => setActive(null)}
                className="ct-node"
                data-on={on || undefined}
                data-wired={wired.has(c.id) || undefined}
              >
                <rect x={x - 16} y={y - 16} width={32} height={32} fill="transparent" className="ct-node-hit" />
                <rect x={x - 8} y={y - 8} width={16} height={16} className="ct-node-ring" />
                <rect x={x - 5} y={y - 5} width={10} height={10} fill={c.color} />
                <g className="ct-node-sel" aria-hidden="true">
                  <rect x={x - 14} y={y - 14} width={28} height={28} fill="none" stroke="#fff" strokeWidth={1.2} />
                  {[
                    [-14, -14],
                    [14, -14],
                    [-14, 14],
                    [14, 14],
                  ].map(([dx, dy]) => (
                    <rect key={`${dx}${dy}`} x={x + dx - 3} y={y + dy - 3} width={6} height={6} fill="#fff" stroke="#1c1c1c" strokeWidth={1} />
                  ))}
                </g>
                <text x={x} y={y - 19} textAnchor="middle" className="ct-node-label">
                  {c.label.toUpperCase()}
                </text>
              </a>
            );
          })}
          <g transform={`translate(${px(YOU.x)} ${px(YOU.y)})`}>
            <circle r={13} className="ct-you-ring" />
            <path d="M0 -9 L9 0 L0 9 L-9 0 Z" fill="#e3342f" stroke="#1c1c1c" strokeWidth={2} />
            <circle r={2.5} fill="#fff" />
            <text y={25} textAnchor="middle" className="ct-node-label">
              YOU
            </text>
          </g>
        </svg>
      </div>
      {/* Visual only: hover routes change it constantly, so the copy result is announced
          by the page's own status region instead. */}
      <div className="ct-map-foot" aria-hidden="true">
        <span>&gt;</span>
        {copyState === "done" ? (
          <span className="ct-map-msg">
            packet sent · <b>{EMAIL}</b> copied
          </span>
        ) : copyState === "failed" ? (
          <span className="ct-map-msg">
            copy blocked · <b>{EMAIL}</b>
          </span>
        ) : hovered ? (
          <span className="ct-map-msg">
            route you → {hovered.id} · <b>{hovered.value}</b>
          </span>
        ) : (
          <span className="ct-map-msg">you are here · pick a town</span>
        )}
      </div>
    </div>
  );
}

export default function ContactPage() {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const copied = copyState === "done";
  const [burst, setBurst] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [wiredState, setWired] = useState<Set<string>>(() => new Set());
  const [musicOn, toggleMusic] = useMusicPref();
  const reduced = usePrefersReducedMotion();

  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const nodeRefs = useRef<(Element | null)[]>([]);
  const agentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const boxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copiedTimer = useRef(0);

  const wired = useMemo(() => (reduced ? new Set(CHANNELS.map((c) => c.id)) : wiredState), [reduced, wiredState]);
  const wire = useCallback((id: string) => setWired((s) => (s.has(id) ? s : new Set(s).add(id))), []);

  const copy = useCallback(async () => {
    window.clearTimeout(copiedTimer.current);
    try {
      await writeClipboard(EMAIL);
      playConfirmChime();
      setCopyState("done");
      setBurst((b) => b + 1);
    } catch {
      // Both ways of copying were refused; the address stays visible on the page.
      setCopyState("failed");
    }
    copiedTimer.current = window.setTimeout(() => setCopyState("idle"), 2400);
  }, []);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  // 1–4 pick a channel (which lights its node), C copies the address.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input, textarea, select, [contenteditable='true']")) return;
      const n = ["1", "2", "3", "4"].indexOf(e.key);
      if (n >= 0) {
        e.preventDefault();
        linkRefs.current[n]?.focus();
      } else if (e.key === "c" || e.key === "C") {
        copy();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [copy]);

  // The map wakes (its land rises) when it scrolls into view. On a single column the
  // agents never travel down to it, so it wires its own routes; on two columns this is
  // only a fallback in case the agents didn't get to run.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timers: number[] = [];
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        map.dataset.state = "awake";
        const wide = window.matchMedia("(min-width: 900px)").matches;
        CHANNELS.forEach((c, i) => timers.push(window.setTimeout(() => wire(c.id), (wide ? 7000 : 700) + i * 380)));
      },
      { threshold: 0.35 },
    );
    io.observe(map);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [wire]);

  // The agents: each flies in, selects its channel row, then carries it to the map and wires the node.
  useEffect(() => {
    if (reduced) return;
    const stage = stageRef.current;
    if (!stage) return;
    let dead = false;
    const anims: Animation[] = [];
    const timers: number[] = [];
    const sleep = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
    const rel = (el: Element) => {
      const r = el.getBoundingClientRect(),
        s = stage.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    };
    const track = (a: Animation) => {
      anims.push(a);
      return a.finished.then(
        () => undefined,
        () => undefined,
      );
    };
    const move = (el: HTMLElement, a: { x: number; y: number }, b: { x: number; y: number }, ms: number) =>
      track(el.animate([{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${b.x}px, ${b.y}px)` }], { duration: ms, easing: EASE, fill: "forwards" }));
    const fade = (el: HTMLElement, to: 0 | 1, ms: number) => track(el.animate([{ opacity: 1 - to }, { opacity: to }], { duration: ms, fill: "forwards" }));

    const run = async (i: number) => {
      await sleep(i * 560);
      const cur = agentRefs.current[i],
        box = boxRefs.current[i],
        row = rowRefs.current[i];
      if (dead || !cur || !box || !row) return;
      const r = rel(row);
      const maxX = stage.clientWidth - 70;
      const from = { x: Math.min(maxX, r.x + r.w * (0.15 + i * 0.22)), y: -120 };
      const at = { x: Math.min(maxX, r.x + r.w * 0.5 + i * 18), y: r.y + r.h * 0.62 };
      fade(cur, 1, 200);
      await move(cur, from, at, 850);
      if (dead) return;
      Object.assign(box.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      const size = box.querySelector(".ct-box-size");
      if (size) size.textContent = `${Math.round(r.w)} × ${Math.round(r.h)}`;
      await fade(box, 1, 180);
      await sleep(650);
      if (dead) return;
      fade(box, 0, 320);
      const node = nodeRefs.current[i];
      if (window.matchMedia("(min-width: 900px)").matches && node) {
        const n = rel(node);
        await move(cur, at, { x: n.x + n.w / 2 - 3, y: n.y + n.h / 2 - 3 }, 950);
        if (dead) return;
        wire(CHANNELS[i].id);
        await sleep(550);
      }
      if (!dead) fade(cur, 0, 380);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        sleep(1100).then(() => CHANNELS.forEach((_, i) => run(i)));
      },
      { threshold: 0.3 },
    );
    io.observe(stage);
    return () => {
      dead = true;
      io.disconnect();
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
    };
  }, [reduced, wire]);

  return (
    <RoomShell room="contact" current="/contact/" tools={<ChiptuneMusic enabled={musicOn} onToggle={toggleMusic} />}>
      <noscript>
        <style>{`.ct-map[data-state="sleep"] .ct-cell { opacity: 1; }`}</style>
      </noscript>
      <main className="rm-main ct-main">
        <p className="ct-sr" role="status">
          {copyState === "done" ? "Email address copied." : copyState === "failed" ? `Couldn't copy. The address is ${EMAIL}.` : ""}
        </p>
        <p className="rm-marker">
          {"// "}ROOM_03 CONTACT <span className="ct-marker-meta">CHANNELS [04] · ALL OPEN</span>
        </p>
        <Giant fit={5.6} label="Let's talk">
          LET&apos;S TALK.
        </Giant>
        <div className="ct-stage" ref={stageRef}>
          <div className="ct-grid">
            <section aria-label="Ways to reach me" className="ct-chan">
              <p className="rm-log">
                <span className="rm-log-who">florian&gt;</span>
                {/* The invisible copy holds the line's final height, so the rows below don't
                    shift while it types. */}
                <span className="ct-log-text">
                  <span className="ct-log-ghost" aria-hidden="true">
                    {LOG_TEXT} <b>{LOG_CTA}</b>
                  </span>
                  <span className="ct-log-live">
                    <TypewriterText
                      segments={[{ text: `${LOG_TEXT} ` }, { text: LOG_CTA, style: { color: "var(--text)", fontWeight: 700 } }]}
                      startDelay={250}
                    />
                    <span className="rm-caret" aria-hidden="true" />
                  </span>
                </span>
              </p>
              <ul className="ct-rows">
                {CHANNELS.map((c, i) => (
                  <li
                    key={c.id}
                    ref={(el) => {
                      rowRefs.current[i] = el;
                    }}
                    className="ct-row"
                    style={{ ["--c" as string]: c.color }}
                    data-on={active === c.id || undefined}
                  >
                    <a
                      ref={(el) => {
                        linkRefs.current[i] = el;
                      }}
                      href={c.href}
                      {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      onMouseEnter={() => {
                        setActive(c.id);
                        playHoverBlip();
                      }}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(c.id)}
                      onBlur={() => setActive(null)}
                      className="ct-link"
                    >
                      <span className="rm-sel" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                        <span>channel/{c.id}</span>
                      </span>
                      <span className="ct-n">{c.n}</span>
                      <span className="ct-body">
                        <span className="ct-label">{c.label}</span>
                        <span className="ct-value">
                          {c.value.includes("@") ? (
                            <>
                              {c.value.split("@")[0]}@<wbr />
                              {c.value.split("@")[1]}
                            </>
                          ) : (
                            c.value
                          )}
                        </span>
                      </span>
                      <span className="ct-go" data-has-copy={c.id === "email" || undefined} aria-hidden="true">
                        {c.external ? <ArrowUpRight size={22} /> : <ArrowRight size={22} />}
                      </span>
                    </a>
                    {c.id === "email" && (
                      <button
                        type="button"
                        onClick={copy}
                        className="ct-copy"
                        data-done={copied || undefined}
                        aria-label={copied ? "Email address copied" : "Copy email address"}
                      >
                        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        <span className="ct-copy-txt">{copied ? "Copied" : "Copy"}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="ct-keys" aria-hidden="true">
                <kbd>1</kbd>
                <kbd>2</kbd>
                <kbd>3</kbd>
                <kbd>4</kbd> pick a channel <span>·</span> <kbd>C</kbd> copy the address
              </p>
            </section>

            <NetworkMap
              active={active}
              setActive={setActive}
              wired={wired}
              reduced={reduced}
              burst={burst}
              copyState={copyState}
              nodeRefs={nodeRefs}
              mapRef={mapRef}
            />
          </div>

          <div className="ct-agents" aria-hidden="true">
            {AGENTS.map((a, i) => (
              <div
                key={a.name}
                className="ct-box"
                style={{ ["--sel" as string]: a.color }}
                ref={(el) => {
                  boxRefs.current[i] = el;
                }}
              >
                <i />
                <i />
                <i />
                <i />
                <span className="ct-box-name">
                  {a.name} → channel/{CHANNELS[i].id}
                </span>
                <span className="ct-box-size" />
              </div>
            ))}
            {AGENTS.map((a, i) => (
              <div
                key={a.name}
                className="ct-agent"
                ref={(el) => {
                  agentRefs.current[i] = el;
                }}
              >
                <Cursor color={a.color} />
                <span className="ct-agent-tag" style={{ background: a.color }}>
                  {a.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        <nav aria-label="Other sites" className="ct-sites">
          <p className="ct-sites-head">
            {"// "}ELSEWHERE <span>or start with my work</span>
          </p>
          <ul>
            {SITES.map((s) => (
              <li key={s.href} style={{ ["--c" as string]: s.color }}>
                <a href={s.href} onMouseEnter={playHoverBlip}>
                  <span className="rm-sel" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <span>site/{s.href.replace("https://", "").split(".")[0]}</span>
                  </span>
                  <span className="ct-site-domain">{s.href.replace("https://", "")}</span>
                  <span className="ct-site-label">{s.label}</span>
                  <ArrowUpRight size={16} aria-hidden="true" className="ct-site-go" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </RoomShell>
  );
}
