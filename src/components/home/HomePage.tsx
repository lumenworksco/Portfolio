"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { achievements, POKEDEX_UPDATED_FALLBACK } from "@/data/achievements";
import { useSeenAchievements } from "@/lib/useSeenAchievements";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { ArrowRight, ArrowUpRight, Check, Copy, Menu, X } from "lucide-react";
import Ball from "@/components/agent/Ball";
import { AnimatePresence } from "framer-motion";
import AgentSwarm from "./AgentSwarm";
import OrbChapters from "./OrbChapters";
import { BOOT_SCRIPT, PENDING_CSS } from "./writer";
import {
  ABOUT,
  CONTACT,
  FLAGSHIPS,
  GUIDES,
  HERO,
  MATRIX,
  MATRIX_CATS,
  NOW,
  PATH,
  QUICK_LINKS,
  ROOMS,
  SECTIONS,
  type Flagship,
  type MatrixCat,
  type Rich,
} from "@/data/home";

const DEX_TOTAL = achievements.length;
const DEX_UPDATED = new Date(`${process.env.NEXT_PUBLIC_POKEDEX_UPDATED || POKEDEX_UPDATED_FALLBACK}T12:00:00Z`)
  .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
  .toUpperCase();

/** Counts a number up once it scrolls into view; text like "Top 50" keeps its prefix. */
function CountUp({ value }: { value: string }) {
  const reduced = usePrefersReducedMotion();
  const m = value.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!m || reduced) return;
    const el = ref.current;
    if (!el) return;
    const [, pre, num, post] = m;
    const target = parseFloat(num);
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    let raf = 0;
    const written = () =>
      document.documentElement.dataset.hb !== "on" || !el.closest("[data-w]:not([data-done])");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let start = 0;
      setShown(`${pre}${(0).toFixed(decimals)}${post}`);
      const step = (now: number) => {
        // Start counting once an agent has written the number.
        if (!start) {
          if (!written()) {
            raf = requestAnimationFrame(step);
            return;
          }
          start = now;
        }
        const p = Math.min(1, (now - start) / 1100);
        const eased = 1 - Math.pow(1 - p, 3);
        setShown(`${pre}${(target * eased).toFixed(decimals)}${post}`);
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per value
  }, [value, reduced]);
  return <span ref={ref}>{shown}</span>;
}

function tiltCard(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType === "touch") return;
  const card = e.currentTarget.querySelector<HTMLElement>(".hp-tcard");
  if (!card) return;
  const r = card.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  card.style.setProperty("--rx", `${((0.5 - y) * 18).toFixed(2)}deg`);
  card.style.setProperty("--ry", `${((x - 0.5) * 24).toFixed(2)}deg`);
  card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
  card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
}

function resetCard(e: React.PointerEvent<HTMLElement>) {
  const card = e.currentTarget.querySelector<HTMLElement>(".hp-tcard");
  if (!card) return;
  for (const v of ["--rx", "--ry", "--mx", "--my"]) card.style.removeProperty(v);
}

function RichText({ parts }: { parts: Rich }) {
  return (
    <>
      {parts.map((p, i) => (p.b ? <strong key={i}>{p.t}</strong> : <span key={i}>{p.t}</span>))}
    </>
  );
}

function Marker({ index, id }: { index: number; id: string }) {
  return (
    <p className="hp-marker" data-layer={`marker/${id}`}>
      {`// 0${index}.00 SEC_${id.toUpperCase()} INDEX [0${index}/0${SECTIONS.length}]`}
    </p>
  );
}

export default function HomePage() {
  const [active, setActive] = useState<string>("top");
  const [menuOpen, setMenuOpen] = useState(false);
  const [chapters, setChapters] = useState(false);
  const coreRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  // The agent core opens the seven chapters. /#chapters (where the old /orb page now
  // sends people) opens them straight away.
  useEffect(() => {
    const check = () => window.location.hash === "#chapters" && setChapters(true);
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);
  const closeChapters = useCallback(() => {
    setChapters(false);
    if (window.location.hash === "#chapters") history.replaceState(null, "", window.location.pathname + window.location.search);
    coreRef.current?.focus({ preventScroll: true });
  }, []);

  // The phone menu closes on Escape and on any click outside it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".hp-nav, .hp-menu")) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [menuOpen]);
  const { seenCount } = useSeenAchievements();

  // Backtick opens the hidden terminal, as on the old home page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "`" && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== "INPUT" && tag !== "TEXTAREA") router.push("/terminal/");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["top", ...SECTIONS.map((s) => s.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <div className="hp">
      {/* Before first paint: hide the parts the agents will write (see writer.ts). */}
      <style dangerouslySetInnerHTML={{ __html: PENDING_CSS }} />
      <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      <div className="hp-grain" aria-hidden="true" />
      <AgentSwarm />

      <div className="hp-gridlines" aria-hidden="true" />
      <nav className="hp-nav" aria-label="Main" data-layer="nav">
        <a href="#top" className="hp-nav-mark" aria-label="Back to top">
          FB
        </a>
        <a href="#top" className="hp-nav-name">
          FLORIAN.
        </a>
        <span className="hp-nav-links">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>
              {s.label}
            </a>
          ))}
        </span>
        <Link href="/pokedex/" className="hp-nav-dex" aria-label={`Pokédex, ${seenCount} of ${DEX_TOTAL} seen`}>
          <span className="hp-nav-ball" aria-hidden="true" />
          <span>Pokédex</span>
          <b>
            {String(seenCount).padStart(2, "0")}/{DEX_TOTAL}
          </b>
        </Link>
        <Link className="hp-nav-cta" href="/contact/">
          Say hello
        </Link>
        <button
          type="button"
          className="hp-nav-menu"
          aria-expanded={menuOpen}
          aria-controls="hp-menu"
          aria-label={menuOpen ? "Close the menu" : "Open the menu"}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>
      {menuOpen && (
        <div className="hp-menu" id="hp-menu">
          {SECTIONS.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} onClick={() => setMenuOpen(false)} aria-current={active === s.id ? "true" : undefined}>
              <span>0{i + 1}</span>
              {s.label}
            </a>
          ))}
        </div>
      )}

      {/* ---------------- Hero ---------------- */}
      <header id="top" className="hp-hero">
        <h1 className="hp-giant" aria-label="Florian Braùn, portfolio" data-layer="headline">
          <span aria-hidden="true">PORTFOLIO</span>
        </h1>

        <div className="hp-hero-grid">
          <div className="hp-hero-left">
            <p className="hp-hello" data-layer="greeting">
              {HERO.hello}
            </p>
            <p className="hp-name" data-layer="name">
              {HERO.name}
            </p>
            <p className="hp-role" data-layer="role">
              <i /> {HERO.role}
            </p>
            <p className="hp-pitch" data-layer="pitch">
              <RichText parts={HERO.pitch} />
            </p>
            <div className="hp-ctas">
              <a className="hp-btn hp-btn-ghost" href="#builds" data-layer="cta/builds">
                View the builds <ArrowRight size={14} />
              </a>
              <a className="hp-btn hp-btn-solid" href="#contact" data-layer="cta/contact">
                Get in touch
              </a>
            </div>
            <div className="hp-quick" aria-label="Other sites">
              {QUICK_LINKS.map((l) => (
                <a key={l.href} href={l.href} data-layer={`link/${l.label}`}>
                  {l.label} <ArrowUpRight size={12} />
                </a>
              ))}
            </div>
            <dl className="hp-stats">
              {HERO.stats.map((s) => (
                <div key={s.label} data-layer={`stat/${s.label}`}>
                  <dt>{s.label}</dt>
                  <dd>
                    <CountUp value={s.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <button
            ref={coreRef}
            type="button"
            onClick={() => setChapters(true)}
            className="hp-portrait hp-core"
            data-layer="agent-core"
            data-core=""
            aria-haspopup="dialog"
            aria-label="The agent core: open the orb and browse seven chapters of my life"
          >
            <Ball className="hp-orb" />
            <span className="hp-brackets" aria-hidden="true" />
            <span className="hp-core-top" aria-hidden="true">
              <span>CORE_01</span>
              <span>{HERO.badge}</span>
            </span>
            <span className="hp-core-cap">
              <i /> Agent core · online
            </span>
            <span className="hp-core-hint" aria-hidden="true">
              Click the core
            </span>
          </button>

          <aside className="hp-now" aria-label="Right now">
            <p className="hp-now-head">
              <span>Right now</span>
              <span className="hp-live">
                <i /> Live
              </span>
            </p>
            {NOW.map((n) => (
              <article key={n.n} className="hp-now-card" data-layer={`now/${n.title}`}>
                <p className="hp-now-meta">
                  <span>{n.n}.</span>
                  <span>{n.tag}</span>
                </p>
                <h2>{n.title}</h2>
                <p>{n.text}</p>
              </article>
            ))}
          </aside>
        </div>
      </header>

      <main>
        {/* ---------------- About ---------------- */}
        <section id="about" className="hp-sec">
          <Marker index={1} id="about" />
          <p className="hp-eyebrow" data-layer="eyebrow/about">
            {ABOUT.eyebrow}
          </p>
          <h2 className="hp-h2" data-layer="title/about">
            {ABOUT.title}
          </h2>
          <div className="hp-about">
            <div className="hp-about-text">
              {ABOUT.paragraphs.map((p, i) => (
                <p key={i} data-layer={`paragraph/${i + 1}`}>
                  <RichText parts={p} />
                </p>
              ))}
              <blockquote data-layer="quote">“{ABOUT.quote}”</blockquote>
            </div>
            <ol className="hp-principles">
              {ABOUT.principles.map((p) => (
                <li key={p.n} data-layer={`principle/${p.title}`}>
                  <span>{p.n}</span>
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- Builds ---------------- */}
        <section id="builds" className="hp-sec">
          <Marker index={2} id="builds" />
          <p className="hp-eyebrow" data-layer="eyebrow/builds">
            Architectural showcase
          </p>
          <h2 className="hp-h2" data-layer="title/builds">
            Flagship Builds
          </h2>
          <p className="hp-lede" data-layer="lede/builds">
            A trading system on its twelfth version, a student wellbeing venture and a small lab of open-source hardware.
          </p>
          <div className="hp-flags">
            {FLAGSHIPS.map((f) => (
              <FlagshipCard key={f.id} f={f} />
            ))}
          </div>
        </section>

        {/* ---------------- Path ---------------- */}
        <section id="path" className="hp-sec">
          <Marker index={3} id="path" />
          <p className="hp-eyebrow" data-layer="eyebrow/path">
            Trajectory
          </p>
          <h2 className="hp-h2" data-layer="title/path">
            Luxembourg → Leuven → Tsukuba
          </h2>
          <ol className="hp-path">
            {PATH.map((p) => (
              <li key={p.when + p.title} data-live={p.live || p.next || undefined} data-layer={`path/${p.org}`}>
                <span className="hp-path-when">{p.when}</span>
                <div>
                  <h3>
                    {p.title} <span>/ {p.org}</span>
                  </h3>
                  <p>{p.text}</p>
                </div>
                {p.live && <span className="hp-path-live">Active</span>}
                {p.next && <span className="hp-path-live hp-path-next">Upcoming</span>}
              </li>
            ))}
          </ol>
        </section>

        {/* ---------------- Matrix ---------------- */}
        <Matrix />

        {/* ---------------- Explore ---------------- */}
        <section id="explore" className="hp-sec">
          <Marker index={5} id="explore" />
          <p className="hp-eyebrow" data-layer="eyebrow/explore">
            Elsewhere on braunf.com
          </p>
          <h2 className="hp-h2" data-layer="title/explore">
            Pick a Door
          </h2>
          <div className="hp-explore">
            {GUIDES.map((g, i) => (
              <a
                key={g.id}
                href={g.href}
                className={`hp-guide hp-guide-${i ? "right" : "left"}`}
                onPointerMove={tiltCard}
                onPointerLeave={resetCard}
                data-layer={`door/${g.title}`}
              >
                <span className="hp-tcard">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
                  <img src={g.img} alt={g.alt} width={868} height={1212} draggable={false} loading="lazy" />
                  <span className="hp-tcard-holo" aria-hidden="true" />
                  <span className="hp-tcard-glare" aria-hidden="true" />
                </span>
                <span className="hp-guide-title">{g.title}</span>
                <span className="hp-guide-cap">{g.caption}</span>
                <span className="hp-guide-go">
                  Enter <ArrowUpRight size={13} />
                </span>
              </a>
            ))}
            <div className="hp-doors">
              <Link href="/pokedex/" className="hp-dex" data-layer="door/Pokédex">
                <span className="hp-dex-ball" aria-hidden="true" />
                <span className="hp-dex-body">
                  <span className="hp-dex-title">POKéDEX</span>
                  <span className="hp-dex-lcd">
                    <span>
                      SEEN {String(seenCount).padStart(2, "0")}/{DEX_TOTAL}
                    </span>
                    <span>UPD {DEX_UPDATED}</span>
                  </span>
                </span>
                <span className="hp-dex-arrow" aria-hidden="true">
                  ▸
                </span>
              </Link>
              <Link href="/pokedex/#now" className="hp-door" data-layer="door/Now">
                <span className="hp-door-live" aria-hidden="true" />
                <span>
                  <b>Now</b>
                  <span>Live GitHub and Hugging Face activity</span>
                </span>
                <ArrowUpRight size={16} />
              </Link>
              <Link href="/contact/" className="hp-door" data-layer="door/Contact">
                <span className="hp-door-mail" aria-hidden="true">
                  ✉
                </span>
                <span>
                  <b>Contact</b>
                  <span>Say hello, plus every project link</span>
                </span>
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------- Contact ---------------- */}
        <Contact />
      </main>

      <footer className="hp-foot">
        <nav aria-label="Elsewhere on braunf.com">
          {ROOMS.map((r) =>
            r.href.startsWith("/") ? (
              <Link key={r.name} href={r.href}>
                {r.name}
              </Link>
            ) : (
              <a key={r.name} href={r.href}>
                {r.name}
              </a>
            ),
          )}
        </nav>
        <p>
          © 2016–{process.env.NEXT_PUBLIC_BUILD_YEAR} Florian Braùn. Leuven, Belgium. Press <kbd>`</kbd> for something hidden.
        </p>
      </footer>

      <AnimatePresence>{chapters && <OrbChapters onClose={closeChapters} />}</AnimatePresence>
    </div>
  );
}

function FlagshipCard({ f }: { f: Flagship }) {
  const [tab, setTab] = useState(0);
  const layer = f.layers[tab];
  return (
    <article className="hp-flag" data-layer={`card/${f.id}`}>
      <div className="hp-flag-head">
        <span className="hp-chip-red" data-layer={`kicker/${f.id}`}>
          <i /> {f.kicker}
        </span>
        <a className="hp-flag-link" href={f.link.href} target="_blank" rel="noopener noreferrer">
          {f.link.label} <ArrowUpRight size={14} />
        </a>
      </div>
      <h3 className="hp-flag-title" data-layer={`title/${f.id}`}>
        {f.title}
      </h3>
      <p className="hp-flag-text">{f.text}</p>
      <dl className="hp-tiles">
        {f.stats.map((s) => (
          <div key={s.label} data-layer={`metric/${s.label}`}>
            <dd>
              <CountUp value={s.value} />
            </dd>
            <dt>{s.label}</dt>
          </div>
        ))}
      </dl>
      <p className="hp-mono-title">{f.layersTitle}</p>
      <p className="hp-mono-sub">Click a layer to inspect it</p>
      <div className="hp-tabs" role="tablist" aria-label={`${f.title}: ${f.layersTitle}`}>
        {f.layers.map((l, i) => (
          <button
            key={l.tab}
            role="tab"
            type="button"
            aria-selected={i === tab}
            onClick={() => setTab(i)}
            data-layer={`tab/${l.tab}`}
          >
            {l.tab}
          </button>
        ))}
      </div>
      <div className="hp-layer" role="tabpanel" data-layer={`panel/${layer.title}`} key={layer.tab}>
        <p className="hp-layer-kicker">
          {`LAYER 0${tab + 1} // ${layer.tab.replace(/^L\d+:\s*/, "").toUpperCase()}`}
        </p>
        <h4>{layer.title}</h4>
        <p>{layer.text}</p>
        <div className="hp-chips">
          {layer.chips.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>
    </article>
  );
}

function Matrix() {
  const [cat, setCat] = useState<MatrixCat | "All">("All");
  const items = cat === "All" ? MATRIX : MATRIX.filter((m) => m.cat === cat);
  return (
    <section id="matrix" className="hp-sec">
      <Marker index={4} id="matrix" />
      <p className="hp-eyebrow" data-layer="eyebrow/matrix">
        Engineering index
      </p>
      <h2 className="hp-h2" data-layer="title/matrix">
        The Systems Matrix
      </h2>
      <p className="hp-lede" data-layer="lede/matrix">
        Everything else: products, devices, competitions and the organisations I help run.
      </p>
      <div className="hp-filters" role="group" aria-label="Filter the matrix">
        {(["All", ...MATRIX_CATS] as const).map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} data-layer={`filter/${c}`}>
            {c} <span>{c === "All" ? MATRIX.length : MATRIX.filter((m) => m.cat === c).length}</span>
          </button>
        ))}
      </div>
      <ul className="hp-grid">
        {items.map((m) => {
          const inner = (
            <>
              <p className="hp-cell-meta">
                <span className="hp-chip-red">{m.kicker}</span>
                {m.year && <span>{m.year}</span>}
              </p>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              <div className="hp-chips">
                {m.chips.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </>
          );
          return (
            <li key={m.title} data-layer={`matrix/${m.title}`}>
              {m.href ? (
                <a href={m.href} target={m.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                  {inner}
                  <ArrowUpRight className="hp-cell-arrow" size={16} aria-hidden="true" />
                </a>
              ) : (
                <div>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);
  return (
    <section id="contact" className="hp-sec hp-contact">
      <Marker index={6} id="contact" />
      <p className="hp-eyebrow" data-layer="eyebrow/contact">
        {CONTACT.eyebrow}
      </p>
      <h2 className="hp-h2 hp-contact-title" data-layer="title/contact">
        {CONTACT.title[0]}
        <br />
        {CONTACT.title[1]}
      </h2>
      <p className="hp-lede" data-layer="lede/contact">
        {CONTACT.text}
      </p>
      <div className="hp-contact-row">
        <a className="hp-email" href={`mailto:${CONTACT.email}`} data-layer="email">
          {CONTACT.email}
        </a>
        <button
          type="button"
          className="hp-btn hp-btn-solid"
          data-layer="copy-email"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(CONTACT.email);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            } catch {
              window.location.href = `mailto:${CONTACT.email}`;
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy email address"}
        </button>
      </div>
      <div className="hp-contact-links">
        {CONTACT.links.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" data-layer={`link/${l.label}`}>
            {l.label} <ArrowUpRight size={13} />
          </a>
        ))}
      </div>
    </section>
  );
}
