"use client";

// The home page builds itself. Each section starts as a dashed wireframe; when it scrolls
// into view the agent panel streams the steps for that section (see BUILDS in
// src/data/home.ts) and the section fills in. It is a scripted replay, not a live model,
// and the panel says so. With reduced motion everything is built from the start.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  ALSO_BUILT,
  BUILDS,
  CONTACT,
  FLAGSHIPS,
  INTRO,
  LANGUAGES,
  OFF_DUTY,
  PATH,
  RECOGNITION,
  ROOMS,
  SMALLER,
} from "@/data/home";

type State = "idle" | "wire" | "built";
type Kind = "step" | "done" | "cmd" | "err" | "note";
interface Line {
  id: number;
  time: string;
  text: string;
  kind: Kind;
}

const STEP_MS = 230;
const FAST_MS = 45;
const WIRE_HOLD_MS = 350;

const stamp = () =>
  new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

type Target =
  | { type: "section"; id: string; name: string }
  | { type: "room"; href: string; name: string };

const TARGETS: (Target & { words: string[]; hint: string })[] = [
  ...BUILDS.map((b) => ({
    type: "section" as const,
    id: b.id,
    name: b.name,
    words: [b.id, b.name, ...b.aliases].map(norm),
    hint: "Section on this page",
  })),
  ...ROOMS.map((r) => ({
    type: "room" as const,
    href: r.href,
    name: r.name,
    words: [r.name, ...r.aliases].map(norm),
    hint: r.text,
  })),
];

function resolve(q: string) {
  const n = norm(q).replace(/^(go to|open|jump to|show|cd)\s+/, "");
  if (!n) return null;
  return (
    TARGETS.find((t) => t.words.includes(n)) ??
    TARGETS.find((t) => t.words.some((w) => w.startsWith(n))) ??
    null
  );
}

export default function HomeBuild() {
  const reduced = usePrefersReducedMotion();
  const [states, setStates] = useState<Record<string, State>>(() =>
    Object.fromEntries(BUILDS.map((b) => [b.id, "idle" as State])),
  );
  const [lines, setLines] = useState<Line[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [fast, setFast] = useState(false);
  const queue = useRef<string[]>([]);
  const busy = useRef(false);
  const lineId = useRef(0);
  const timers = useRef<number[]>([]);
  const fastRef = useRef(false);
  fastRef.current = fast;

  const push = useCallback((text: string, kind: Kind) => {
    setLines((ls) => [...ls.slice(-80), { id: lineId.current++, time: stamp(), text, kind }]);
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const runNext = useCallback(() => {
    if (busy.current) return;
    const id = queue.current.shift();
    if (!id) {
      setActive(null);
      return;
    }
    const build = BUILDS.find((b) => b.id === id)!;
    busy.current = true;
    setActive(id);
    setStates((s) => ({ ...s, [id]: "wire" }));
    push(`build #${build.id}`, "cmd");
    let i = 0;
    const step = () => {
      const ms = fastRef.current ? FAST_MS : STEP_MS;
      if (i < build.log.length) {
        push(build.log[i++], "step");
        later(step, ms);
      } else {
        later(() => {
          setStates((s) => ({ ...s, [id]: "built" }));
          push(`${build.name} built`, "done");
          busy.current = false;
          runNext();
        }, fastRef.current ? FAST_MS : WIRE_HOLD_MS);
      }
    };
    later(step, fastRef.current ? FAST_MS : STEP_MS);
  }, [push]);

  const enqueue = useCallback(
    (id: string) => {
      setStates((s) => {
        if (s[id] === "idle" && !queue.current.includes(id)) {
          queue.current.push(id);
          window.setTimeout(runNext, 0);
        }
        return s;
      });
    },
    [runNext],
  );

  // Start: either show everything (reduced motion) or build the hero.
  useEffect(() => {
    if (reduced) {
      setStates(Object.fromEntries(BUILDS.map((b) => [b.id, "built" as State])));
      setLines([
        { id: lineId.current++, time: stamp(), text: "reduced motion: page shown fully built", kind: "note" },
      ]);
      return;
    }
    push("Scripted replay of how this page is put together.", "note");
    later(() => enqueue("hello"), 400);
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, [reduced, enqueue, push]);

  // Build a section when it scrolls into view.
  useEffect(() => {
    if (reduced) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) enqueue((e.target as HTMLElement).id);
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0.05 },
    );
    BUILDS.forEach((b) => {
      const el = document.getElementById(b.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [reduced, enqueue]);

  const buildAll = () => {
    setFast(true);
    push("build --all", "cmd");
    BUILDS.forEach((b) => enqueue(b.id));
  };

  const builtCount = Object.values(states).filter((s) => s === "built").length;
  const allBuilt = builtCount === BUILDS.length;

  const go = (q: string) => {
    const t = resolve(q);
    if (!t) {
      push(`no section or page called "${q.trim()}". Try builds, path, contact or pokédex.`, "err");
      return false;
    }
    if (t.type === "section") {
      push(`jump ${t.name}`, "cmd");
      enqueue(t.id);
      document.getElementById(t.id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    } else {
      push(`open ${t.name}`, "cmd");
      window.setTimeout(() => (window.location.href = t.href), reduced ? 0 : 250);
    }
    return true;
  };

  const st = (id: string) => states[id];

  return (
    <div className="hb">
      <noscript>
        <style>{`.hb-sec .hb-fill{color:inherit!important;background:none!important;outline:none!important}.hb-typed span{opacity:1!important}`}</style>
      </noscript>

      <header className="hb-top">
        <a className="hb-mark" href="#hello" onClick={(e) => { e.preventDefault(); go("hello"); }}>
          braunf.com
        </a>
        <nav aria-label="Sections">
          {BUILDS.slice(1).map((b) => (
            <a
              key={b.id}
              href={`#${b.id}`}
              data-built={st(b.id) === "built" || undefined}
              onClick={(e) => {
                e.preventDefault();
                go(b.id);
              }}
            >
              {b.name}
            </a>
          ))}
        </nav>
      </header>

      <div className="hb-grid">
        <main className="hb-main">
          {/* Hello */}
          <section id="hello" className="hb-sec hb-hero" data-state={st("hello")} aria-label="Hello">
            <div className="hb-hero-name">
              <h1 className="hb-fill hb-name">
                <Typed text={INTRO.name[0]} on={st("hello") === "built"} instant={reduced} />
                <br />
                <Typed text={INTRO.name[1]} on={st("hello") === "built"} instant={reduced} delay={INTRO.name[0].length} />
              </h1>
              <p className="hb-fill hb-kana" lang="ja" aria-hidden="true">
                {INTRO.kana}
              </p>
            </div>
            <p className="hb-fill hb-lead">{INTRO.lead}</p>
            <p className="hb-fill hb-body">{INTRO.body}</p>
            <dl className="hb-facts">
              {INTRO.facts.map((f) => (
                <div key={f.label} className="hb-fill">
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Builds */}
          <section id="builds" className="hb-sec" data-state={st("builds")} aria-labelledby="h-builds">
            <h2 id="h-builds" className="hb-fill hb-h2">Things I&apos;ve built</h2>
            <ol className="hb-flags">
              {FLAGSHIPS.map((p) => (
                <li key={p.name} className="hb-flag">
                  <h3 className="hb-fill hb-flag-name">{p.name}</h3>
                  <div className="hb-flag-body">
                    <p className="hb-fill hb-role">{p.role}</p>
                    <p className="hb-fill">{p.text}</p>
                    <p className="hb-fill hb-stack">{p.stack}</p>
                    <a className="hb-fill hb-link" href={p.href} target="_blank" rel="noopener noreferrer">
                      {p.linkLabel}
                    </a>
                  </div>
                </li>
              ))}
            </ol>
            <div className="hb-small">
              {SMALLER.map((p) => (
                <div key={p.name} className="hb-small-item">
                  <h3 className="hb-fill hb-h3">{p.name}</h3>
                  <p className="hb-fill hb-role">{p.role}</p>
                  <p className="hb-fill">{p.text}</p>
                  <a className="hb-fill hb-link" href={p.href} target="_blank" rel="noopener noreferrer">
                    {p.linkLabel}
                  </a>
                </div>
              ))}
            </div>
            <p className="hb-fill hb-also">
              {ALSO_BUILT}{" "}
              <a className="hb-link" href="https://projects.braunf.com" target="_blank" rel="noopener noreferrer">
                See every project
              </a>
            </p>
          </section>

          {/* Path */}
          <section id="path" className="hb-sec" data-state={st("path")} aria-labelledby="h-path">
            <h2 id="h-path" className="hb-fill hb-h2">From Luxembourg to Tsukuba</h2>
            <ol className="hb-path">
              {PATH.map((s) => (
                <li key={s.when + s.what} data-now={s.when.includes("onward") || undefined}>
                  <p className="hb-fill hb-when">{s.when}</p>
                  <div>
                    <h3 className="hb-fill hb-h3">
                      {s.what}, <span className="hb-where">{s.where}</span>
                    </h3>
                    <p className="hb-fill">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Recognition */}
          <section id="recognition" className="hb-sec" data-state={st("recognition")} aria-labelledby="h-rec">
            <h2 id="h-rec" className="hb-fill hb-h2">Recognition</h2>
            <ul className="hb-awards">
              {RECOGNITION.map((a) => (
                <li key={a.title}>
                  <p className="hb-fill hb-figure">{a.figure}</p>
                  <h3 className="hb-fill hb-h3">{a.title}</h3>
                  <p className="hb-fill">
                    {a.text}{" "}
                    {a.href && (
                      <a className="hb-link" href={a.href} target="_blank" rel="noopener noreferrer">
                        See them
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
            <p className="hb-fill hb-also">
              The full list, from hackathons to music diplomas, lives in the{" "}
              <a className="hb-link" href="/pokedex/">
                Pokédex
              </a>
              .
            </p>
          </section>

          {/* Off duty */}
          <section id="offduty" className="hb-sec" data-state={st("offduty")} aria-labelledby="h-off">
            <h2 id="h-off" className="hb-fill hb-h2">Off duty</h2>
            <ul className="hb-off">
              {OFF_DUTY.map((o) => (
                <li key={o.title}>
                  <h3 className="hb-fill hb-h3">{o.title}</h3>
                  <p className="hb-fill">
                    {o.text}{" "}
                    {o.href && (
                      <a className="hb-link" href={o.href}>
                        {o.linkLabel}
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
            <p className="hb-fill hb-also">{LANGUAGES}</p>
          </section>

          {/* Contact */}
          <section id="contact" className="hb-sec hb-contact" data-state={st("contact")} aria-labelledby="h-contact">
            <h2 id="h-contact" className="hb-fill hb-h2">Say hello</h2>
            <p className="hb-fill hb-body">
              Open to research collaborations and engineering work, including internships.
            </p>
            <a className="hb-fill hb-email" href="mailto:contact@braunf.com">
              contact@braunf.com
            </a>
            <ul className="hb-links">
              {CONTACT.slice(1).map((c) => (
                <li key={c.label} className="hb-fill">
                  <span>{c.label}</span>
                  <a className="hb-link" href={c.href} target="_blank" rel="noopener noreferrer">
                    {c.value}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <footer className="hb-foot">
            <ul>
              {ROOMS.map((r) => (
                <li key={r.name}>
                  <a href={r.href}>{r.name}</a>
                  <span>{r.text}</span>
                </li>
              ))}
            </ul>
            <p>© Florian Braun. Code under the MIT licence.</p>
          </footer>
        </main>

        <AgentPanel
          lines={lines}
          active={active}
          built={builtCount}
          total={BUILDS.length}
          allBuilt={allBuilt}
          onBuildAll={buildAll}
          reduced={reduced}
        >
          <CommandBar onGo={go} />
        </AgentPanel>
      </div>
    </div>
  );
}

/* Letters appear one after another once `on` turns true. */
function Typed({ text, on, instant, delay = 0 }: { text: string; on: boolean; instant: boolean; delay?: number }) {
  return (
    <span className="hb-typed" aria-label={text}>
      {text.split("").map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ transitionDelay: on && !instant ? `${(delay + i) * 55}ms` : "0ms" }}
          data-on={on || undefined}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

function AgentPanel({
  lines,
  active,
  built,
  total,
  allBuilt,
  onBuildAll,
  reduced,
  children,
}: {
  lines: Line[];
  active: string | null;
  built: number;
  total: number;
  allBuilt: boolean;
  onBuildAll: () => void;
  reduced: boolean;
  children: React.ReactNode;
}) {
  const scroller = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const status = active ? `Building ${BUILDS.find((b) => b.id === active)?.name}` : allBuilt ? "Done" : "Waiting for you to scroll";

  return (
    <aside className="hb-agent" aria-label="Build log">
      <div className="hb-agent-head">
        <span className="hb-dot" data-busy={!!active || undefined} aria-hidden="true" />
        <span className="hb-agent-title">Agent</span>
        <span className="hb-agent-status" aria-live="polite">
          {status}
        </span>
      </div>
      <ol className="hb-log" ref={scroller}>
        {lines.map((l, i) => (
          <li key={l.id} data-kind={l.kind}>
            <time>{l.time}</time>
            <span>
              {l.kind === "cmd" ? "› " : l.kind === "done" ? "✓ " : l.kind === "err" ? "✕ " : ""}
              {l.text}
              {i === lines.length - 1 && active && !reduced && <i className="hb-caret" aria-hidden="true" />}
            </span>
          </li>
        ))}
      </ol>
      <div className="hb-agent-foot">
        <div className="hb-meter" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={built} aria-label="Sections built">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} data-on={i < built || undefined} />
          ))}
        </div>
        <span>
          {built} of {total} built
        </span>
        {!allBuilt && (
          <button type="button" onClick={onBuildAll}>
            Build the rest
          </button>
        )}
      </div>
      {children}
    </aside>
  );
}

function CommandBar({ onGo }: { onGo: (q: string) => boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const n = norm(q);
    return TARGETS.filter((t) => !n || t.words.some((w) => w.includes(n))).slice(0, 7);
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (value: string) => {
    if (onGo(value)) {
      setQ("");
      setOpen(false);
      input.current?.blur();
    }
  };

  return (
    <form
      className="hb-cmd"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const pick = open && matches[sel] ? matches[sel].name : q;
        if (pick.trim()) submit(pick);
      }}
    >
      {open && matches.length > 0 && (
        <ul className="hb-cmd-list" id="hb-cmd-list" role="listbox">
          {matches.map((m, i) => (
            <li
              key={m.name}
              role="option"
              aria-selected={i === sel}
              onMouseDown={(e) => {
                e.preventDefault();
                submit(m.name);
              }}
              onMouseEnter={() => setSel(i)}
            >
              <span>{m.name}</span>
              <span>{m.hint}</span>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor="hb-cmd-input" className="hb-sr">
        Jump to a section or page
      </label>
      <span className="hb-cmd-prompt" aria-hidden="true">
        ›
      </span>
      <input
        id="hb-cmd-input"
        ref={input}
        value={q}
        autoComplete="off"
        spellCheck={false}
        placeholder="Jump to builds, path, contact, pokédex…"
        role="combobox"
        aria-expanded={open}
        aria-controls="hb-cmd-list"
        aria-activedescendant={undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQ(e.target.value);
          setSel(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setSel((s) => Math.min(s + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSel((s) => Math.max(s - 1, 0));
          } else if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
      />
      <kbd aria-hidden="true">/</kbd>
    </form>
  );
}
