"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ArrowRight, Copy, Check } from "lucide-react";
import RoomShell from "@/components/room/RoomShell";
import Giant from "@/components/room/Giant";
import { TypewriterText } from "@/components/room/Typewriter";
import ChiptuneMusic from "@/components/ui/ChiptuneMusic";
import { useMusicPref } from "@/lib/musicPref";
import { playHoverBlip, playConfirmChime } from "@/lib/uiSfx";

const EMAIL = "contact@braunf.com";

const CHANNELS = [
  { id: "email", n: "01", label: "Email", value: EMAIL, href: `mailto:${EMAIL}`, external: false },
  { id: "linkedin", n: "02", label: "LinkedIn", value: "in/braunflorian25", href: "https://www.linkedin.com/in/braunflorian25/", external: true },
  { id: "github", n: "03", label: "GitHub", value: "lumenworksco", href: "https://github.com/lumenworksco", external: true },
];

const SITES = [
  { label: "Personal Projects", href: "https://projects.braunf.com" },
  { label: "Research", href: "https://research.braunf.com" },
  { label: "CalmCampus", href: "https://cc.braunf.com" },
  { label: "DataCamp", href: "https://data.braunf.com" },
];

// ── Network map: a generated landmass with the three channels as nodes ────────
const GW = 40;
const GH = 30;
const CELL = 10;
const NODES: Record<string, { x: number; y: number }> = {
  email: { x: 9, y: 9 },
  linkedin: { x: 24, y: 17 },
  github: { x: 31, y: 7 },
};
const YOU = { x: 15, y: 24 };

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

const ROUTES: [string, string][] = [
  ["you", "linkedin"],
  ["linkedin", "email"],
  ["linkedin", "github"],
];
const at = (id: string) => (id === "you" ? YOU : NODES[id]);
const routePath = (a: string, b: string) => {
  const p = at(a),
    q = at(b);
  return `M${p.x * CELL + 5} ${p.y * CELL + 5} H${q.x * CELL + 5} V${q.y * CELL + 5}`;
};

function NetworkMap({ active, setActive }: { active: string | null; setActive: (id: string | null) => void }) {
  const land = useMemo(() => makeLand(), []);
  const cells = useMemo(() => {
    const out: { x: number; y: number; shore: boolean }[] = [];
    land.forEach((row, y) =>
      row.forEach((v, x) => {
        if (v) out.push({ x, y, shore: !land[y - 1]?.[x] || !land[y + 1]?.[x] || !row[x - 1] || !row[x + 1] });
      }),
    );
    return out;
  }, [land]);
  const hovered = CHANNELS.find((c) => c.id === active);

  return (
    <div className="ct-map">
      <div className="ct-map-bar">
        <span>Network map</span>
        <span className="ct-map-live">
          <i aria-hidden="true" /> 3 nodes online
        </span>
      </div>
      <svg viewBox={`0 0 ${GW * CELL} ${GH * CELL}`} className="ct-map-svg" role="img" aria-label="Map with Email, LinkedIn and GitHub as nodes, connected to you">
        <defs>
          <pattern id="ct-dots" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
            <circle cx={CELL / 2} cy={CELL / 2} r={0.7} fill="rgba(255,255,255,0.09)" />
          </pattern>
          <radialGradient id="ct-sweep" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(43,227,138,0.16)" />
            <stop offset="100%" stopColor="rgba(43,227,138,0)" />
          </radialGradient>
        </defs>
        <rect width={GW * CELL} height={GH * CELL} fill="url(#ct-dots)" />
        {cells.map((c, i) => (
          <rect
            key={i}
            x={c.x * CELL + 1}
            y={c.y * CELL + 1}
            width={CELL - 2}
            height={CELL - 2}
            rx={1.5}
            fill={c.shore ? "rgba(43,227,138,0.32)" : "rgba(43,227,138,0.13)"}
          />
        ))}
        <circle cx={YOU.x * CELL + 5} cy={YOU.y * CELL + 5} r={150} fill="url(#ct-sweep)" className="ct-ping" />
        {ROUTES.map(([a, b]) => {
          // Every node is reached through LinkedIn's junction, so the first leg lights for all of them.
          const lit = !!active && (a === active || b === active || a === "you");
          return (
            <g key={a + b}>
              <path d={routePath(a, b)} fill="none" stroke="rgba(43,227,138,0.25)" strokeWidth={2} />
              <path d={routePath(a, b)} fill="none" stroke="#2be38a" strokeWidth={2} strokeDasharray="4 10" className="ct-flow" opacity={lit ? 1 : 0.55} />
            </g>
          );
        })}
        {CHANNELS.map((c) => {
          const n = NODES[c.id];
          const on = active === c.id;
          const x = n.x * CELL + 5,
            y = n.y * CELL + 5;
          return (
            <a
              key={c.id}
              href={c.href}
              {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              aria-label={`${c.label}: ${c.value}`}
              onMouseEnter={() => setActive(c.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(c.id)}
              onBlur={() => setActive(null)}
              className="ct-node"
              data-on={on || undefined}
            >
              <rect x={x - 16} y={y - 16} width={32} height={32} fill="transparent" />
              <rect x={x - 11} y={y - 11} width={22} height={22} rx={3} className="ct-node-ring" />
              <rect x={x - 5} y={y - 5} width={10} height={10} rx={2} fill="#2be38a" />
              <text x={x} y={y - 17} textAnchor="middle" className="ct-node-label">
                {c.label.toUpperCase()}
              </text>
            </a>
          );
        })}
        <g transform={`translate(${YOU.x * CELL + 5} ${YOU.y * CELL + 5})`}>
          <circle r={12} className="ct-you-ring" />
          <path d="M0 -7 L7 0 L0 7 L-7 0 Z" fill="#eef3ef" />
          <text y={22} textAnchor="middle" className="ct-node-label">
            YOU
          </text>
        </g>
      </svg>
      <div className="ct-map-foot" aria-live="polite">
        <span>&gt;</span>
        {hovered ? (
          <>
            route you → {hovered.label.toLowerCase()} · <b>{hovered.value}</b>
          </>
        ) : (
          "you are here · pick a node"
        )}
      </div>
    </div>
  );
}

export default function ContactPage() {
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [musicOn, toggleMusic] = useMusicPref();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      playConfirmChime();
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard can be unavailable; the address is visible on the page.
    }
  };

  return (
    <RoomShell room="contact" current="/contact/" tools={<ChiptuneMusic enabled={musicOn} onToggle={toggleMusic} />}>
      <main className="rm-main">
        <p className="rm-marker">
          {"// "}ROOM_03 CONTACT <span>CHANNELS [03] · ALL OPEN</span>
        </p>
        <Giant fit={5.6} label="Let's talk">
          LET&apos;S TALK.
        </Giant>
        <p className="rm-log">
          <span className="rm-log-who">florian&gt;</span>
          <span>
            <TypewriterText
              segments={[
                { text: "Open to internships, research collaborations and good conversations. " },
                { text: "Pick a channel.", style: { color: "var(--text)", fontWeight: 700 } },
              ]}
              startDelay={250}
            />
            <span className="rm-caret" aria-hidden="true" />
          </span>
        </p>

        <div className="ct-grid">
          <section aria-label="Ways to reach me">
            <ul className="ct-rows">
              {CHANNELS.map((c) => (
                <li key={c.id} className="ct-row" data-on={active === c.id || undefined}>
                  <a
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
                    <span className="ct-go" aria-hidden="true">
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
                      {copied ? "Copied" : "Copy"}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <nav aria-label="Other sites" className="ct-sites">
              <p>Or start with my work</p>
              <div>
                {SITES.map((s) => (
                  <a key={s.href} href={s.href} onMouseEnter={playHoverBlip}>
                    {s.label} <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </nav>
          </section>

          <NetworkMap active={active} setActive={setActive} />
        </div>
      </main>
    </RoomShell>
  );
}
