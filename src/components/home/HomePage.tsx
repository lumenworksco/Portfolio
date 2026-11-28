"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import Ball from "@/components/agent/Ball";
import type { Palette } from "@/data/lifeChapters";
import AgentSwarm from "./AgentSwarm";
import {
  ABOUT,
  CONTACT,
  FLAGSHIPS,
  HERO,
  MATRIX,
  MATRIX_CATS,
  NOW,
  PATH,
  PORTRAIT,
  ROOMS,
  SECTIONS,
  type Flagship,
  type MatrixCat,
  type Rich,
} from "@/data/home";

const RED: Palette = {
  blue: [0.62, 0.06, 0.05],
  peri: [1.0, 0.32, 0.24],
  lav: [0.42, 0.03, 0.06],
  peach: [1.0, 0.72, 0.58],
};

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
      <div className="hp-grain" aria-hidden="true" />
      <AgentSwarm />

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
        <span className="hp-nav-status">
          <i /> Available
        </span>
        <a className="hp-nav-cta" href="#contact">
          Say hello
        </a>
      </nav>

      {/* ---------------- Hero ---------------- */}
      <header id="top" className="hp-hero">
        <h1 className="hp-giant" aria-label="Florian Braun, portfolio" data-layer="headline">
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
            <dl className="hp-stats">
              {HERO.stats.map((s) => (
                <div key={s.label} data-layer={`stat/${s.label}`}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="hp-portrait" data-layer="portrait">
            {PORTRAIT ? (
              // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
              <img src={PORTRAIT} alt="Florian Braun" />
            ) : (
              <Ball className="hp-orb" palette={RED} />
            )}
            <figcaption>
              <i /> {HERO.badge}
            </figcaption>
          </figure>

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
              <li key={p.when + p.title} data-live={p.live || undefined} data-layer={`path/${p.org}`}>
                <span className="hp-path-when">{p.when}</span>
                <div>
                  <h3>
                    {p.title} <span>/ {p.org}</span>
                  </h3>
                  <p>{p.text}</p>
                </div>
                {p.live && <span className="hp-path-live">Active</span>}
              </li>
            ))}
          </ol>
        </section>

        {/* ---------------- Matrix ---------------- */}
        <Matrix />

        {/* ---------------- Contact ---------------- */}
        <Contact />
      </main>

      <footer className="hp-foot">
        <nav aria-label="Elsewhere on braunf.com">
          {ROOMS.map((r) => (
            <a key={r.name} href={r.href}>
              {r.name}
            </a>
          ))}
        </nav>
        <p>© 2026 Florian Braun. Leuven, Belgium. Code under MIT.</p>
      </footer>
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
            <dd>{s.value}</dd>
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
      <Marker index={5} id="contact" />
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
