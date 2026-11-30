"use client";

// The hidden terminal: press ` on any page. It's Florian's own terminal: Ghostty with his
// 抹茶の夜 Matcha Night setup (theme, font, seigaiha background, cursor-trail shader, starship
// prompt, zsh autosuggestions and highlighting, Fuji welcome screen), with the site's agents
// running as background jobs. Commands and their facts live in ./commands.ts.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AGENTS,
  COPY,
  PATTERNS,
  bootItems,
  FIRST_BOOT,
  KOTOWAZA,
  randomProverb,
  candidates,
  complete,
  exec,
  fetchFacts,
  f,
  highlight,
  ln,
  nextId,
  suggest,
  type Item,
  type Line,
  type Row,
  type Seg,
} from "./commands";
import { FUJI_ALPHABET, FUJI_PALETTE, FUJI_PIXELS, FUJI_W } from "./fuji";

const DEFAULT_CHIPS = ["help", "whoami", "ls", "projects", "ask what is he building?", "fuji", "config", "agents", "exit"];
const MAX_ROWS = 800;
const HISTORY_KEY = "tm-history";
const LOOK_KEY = "tm-look";
const CURSOR = "#9ee37d";
/** Ghostty's palette 0–15 (Matcha Night). */
const PALETTE = [
  "#1c2620", "#e2604a", "#a8c97f", "#eeb04e", "#7fa8d8", "#e898b8", "#5cc2a0", "#c4c8b4",
  "#5f6e62", "#f5866e", "#c3e29a", "#f6cd7a", "#a6c8ee", "#f5bcd2", "#8adcbf", "#eef0e2",
];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = () => window.matchMedia("(pointer: coarse)").matches;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const segLen = (segs: Seg[]) => segs.reduce((n, s) => n + s.t.length, 0);

function cutSegs(segs: Seg[], n: number): Seg[] {
  const out: Seg[] = [];
  let left = n;
  for (const s of segs) {
    if (left <= 0) break;
    out.push(left >= s.t.length ? s : { ...s, t: s.t.slice(0, left) });
    left -= s.t.length;
  }
  return out;
}

/** This tab's earlier commands, so ↑ still works after visiting another page. Never rendered. */
function readHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const h: unknown = JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(h) ? h.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

type Look = { bg: string; fireflies: boolean };
const DEFAULT_LOOK: Look = { bg: "seigaiha", fireflies: false };

// ─── Output ────────────────────────────────────────────────────────────────────
const cls = (s: Seg) =>
  [s.tone && s.tone !== "fg" ? `t-${s.tone}` : "", s.bold ? "t-bold" : "", s.ul ? "t-ul" : ""].join(" ").trim() || undefined;

function SegView({ s, onRun }: { s: Seg; onRun: (cmd: string) => void }) {
  if (s.run) {
    const cmd = s.run;
    return (
      <button type="button" className={`gx-run ${cls(s) ?? ""}`} onClick={() => onRun(cmd)}>
        {s.t}
      </button>
    );
  }
  if (s.href) {
    const external = /^https?:/.test(s.href);
    return (
      <a className={`gx-link ${cls(s) ?? ""}`} href={s.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        {s.t}
      </a>
    );
  }
  if (s.pill) {
    return (
      <span className="gx-pill" style={{ background: s.pill }}>
        {s.t}
      </span>
    );
  }
  return <span className={cls(s)}>{s.t}</span>;
}

/** Cells a string takes in the grid: wide (CJK) characters take two. */
const cells = (t: string) => Array.from(t).reduce((n, ch) => n + (ch.codePointAt(0)! >= 0x2e80 ? 2 : 1), 0);

/**
 * A row that wraps on a narrow window keeps its columns: the continuation lines hang under the
 * text after the first gap of two or more spaces (the last gap, for btop's table), as if the
 * terminal were wide enough. Without a gap, an indented row wraps under its indent.
 */
function hang(segs: Seg[], last = false): React.CSSProperties | undefined {
  const text = segs.map((s) => s.t).join("");
  const re = /\S {2,}(?=\S)/g;
  let end = -1;
  for (let mm = re.exec(text); mm; mm = re.exec(text)) {
    end = mm.index + mm[0].length;
    if (!last) break;
  }
  // no gap: an indented line keeps its indent when it wraps
  if (end < 0) end = text.length - text.trimStart().length;
  const at = cells(text.slice(0, end));
  if (!at || at > 30) return undefined;
  // an agent pill before the gap is wider than its text by its padding
  let pos = 0;
  let pills = 0;
  for (const s of segs) {
    if (pos >= end) break;
    if (s.pill) pills++;
    pos += s.t.length;
  }
  const w = `calc(${at}ch + ${pills * 0.9}em)`;
  return { paddingLeft: w, textIndent: `calc(-1 * ${w})` };
}

const Segs = ({ line, onRun }: { line: Line; onRun: (cmd: string) => void }) => (
  <>
    {line.map((s, i) => (
      <SegView key={i} s={s} onRun={onRun} />
    ))}
  </>
);

const PICK_PROVERB = `(function(){var P=${JSON.stringify(KOTOWAZA).replace(/</g, "\\u003c")},i=Math.floor(Math.random()*P.length),e=document.currentScript.previousElementSibling,t=e.firstElementChild.children;t[1].textContent=P[i][0];t[2].textContent=P[i][1];e.lastElementChild.textContent=P[i][2];e.setAttribute("data-i",i);e.removeAttribute("data-wait")})()`;

/** Mt. Fuji from his welcome screen, drawn pixel for pixel. */
function Fuji() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    FUJI_PIXELS.forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) {
        const ch = row[xx];
        if (ch === ".") continue;
        ctx.fillStyle = FUJI_PALETTE[FUJI_ALPHABET.indexOf(ch)];
        ctx.fillRect(xx, yy, 1, 1);
      }
    });
  }, []);
  return <canvas ref={ref} className="gx-fuji" width={FUJI_W} height={FUJI_PIXELS.length} aria-hidden />;
}

/** His custom Ghostty dock icon: a moegi ghost on an ink-green screen. */
const GhostIcon = () => (
  <svg className="gx-ghost" viewBox="0 0 16 16" aria-hidden>
    <defs>
      <linearGradient id="gx-screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#121914" />
        <stop offset="1" stopColor="#1f3326" />
      </linearGradient>
    </defs>
    <rect x="0.5" y="0.5" width="15" height="15" rx="3.5" fill="url(#gx-screen)" stroke="#2d4733" />
    <path d="M8 3.2c-2.3 0-3.6 1.6-3.6 3.7v5.4l1.2-.9 1.2.9 1.2-.9 1.2.9 1.2-.9 1.2.9V6.9C11.6 4.8 10.3 3.2 8 3.2z" fill="#c3e29a" />
    <circle cx="6.6" cy="7.4" r=".75" fill="#121914" />
    <circle cx="9.4" cy="7.4" r=".75" fill="#121914" />
  </svg>
);

/** His starship prompt: ╭─ ~ … ✦ jobs 時 time / ╰─❯ */
function Prompt({ time, err, dur, children }: { time: string; err: boolean; dur?: string; children: React.ReactNode }) {
  return (
    <div className="gx-prompt" data-prompt>
      <div className="gx-pl">
        <span className="gx-corner gx-corner-top" aria-hidden>
          ╭─
        </span>
        <span className="t-g t-bold"> ~</span>
        {dur && <span className="t-f"> {dur}</span>}
        <span className="gx-fill" />
        <span className="t-m" title={`${AGENTS} agents running in the background`}>
          ✦ {AGENTS}
        </span>
        <span className="t-f"> 時 {time}</span>
      </div>
      <div className="gx-pl gx-pl2">
        <span className="gx-corner gx-corner-bot" aria-hidden>
          ╰─
        </span>
        {/* the space sits inside the span: a flex row drops whitespace-only text */}
        <span className={`t-bold ${err ? "t-e" : "t-G"}`}>❯ </span>
        {children}
      </div>
    </div>
  );
}

function RowView({
  row,
  onRun,
  cursorRef,
}: {
  row: Row;
  onRun: (cmd: string) => void;
  cursorRef: React.RefObject<HTMLSpanElement | null>;
}) {
  switch (row.kind) {
    case "prompt":
      return (
        <Prompt time={row.time} err={row.err} dur={row.dur}>
          <span className="gx-past">
            {highlight(row.text).map((s, i) => (
              <span key={i} className={cls(s)}>
                {s.t}
              </span>
            ))}
          </span>
        </Prompt>
      );
    case "fetch": {
      // before the page is live the proverb is not picked yet: keep its space, show nothing
      const [jp, ro, en] = row.proverb ?? ["\u00a0", "", "\u00a0"];
      return (
        <div className="gx-fetch">
          <div className="gx-fetch-top">
            <Fuji />
            <div className="gx-facts">
              <div>
                <span className="t-G t-bold">florian</span>
                <span className="t-f">@</span>
                <span className="t-G t-bold">braunf</span>
              </div>
              <div className="t-f gx-clip">─────────────────────────────</div>
              {fetchFacts(row.uptime).map(([k, v]) => (
                <div key={k} className="gx-fact">
                  <span className="t-g">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
              <div className="gx-dots" aria-hidden>
                <div>
                  {PALETTE.slice(0, 8).map((c) => (
                    <i key={c} style={{ color: c }}>
                      ●
                    </i>
                  ))}
                </div>
                <div>
                  {PALETTE.slice(8).map((c) => (
                    <i key={c} style={{ color: c }}>
                      ●
                    </i>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="gx-proverb" data-wait={row.proverb ? undefined : ""} suppressHydrationWarning>
            <div>
              <span className="t-e">◉</span>
              <span className="t-G t-bold" lang="ja" suppressHydrationWarning>
                {jp}
              </span>
              <span className="t-f" suppressHydrationWarning>
                {ro}
              </span>
            </div>
            <div className="t-d" suppressHydrationWarning>
              {en}
            </div>
          </div>
          {/* picks the first proverb while the HTML loads, so it shows with everything else; React then keeps it */}
          {!row.proverb && <script dangerouslySetInnerHTML={{ __html: PICK_PROVERB }} />}
        </div>
      );
    }
    case "bat":
      return (
        <div className="gx-bat">
          <div className="gx-bat-rule" data-j="top" aria-hidden />
          <div className="gx-bat-row">
            <span className="gx-bat-n" />
            <span>
              File: <span className="t-bold">{row.file}</span>
            </span>
          </div>
          <div className="gx-bat-rule" data-j="mid" aria-hidden />
          {row.lines.map((l, i) => (
            <div className="gx-bat-row" key={i}>
              <span className="gx-bat-n">{String(i + 1).padStart(4)}</span>
              <span style={hang(l)}>
                <Segs line={l} onRun={onRun} />
              </span>
            </div>
          ))}
          <div className="gx-bat-rule" data-j="bot" aria-hidden />
        </div>
      );
    case "box":
      return (
        <fieldset className="gx-box">
          <legend>
            <span className="t-f">┐</span>
            <span className="t-G t-bold">{row.title}</span>
            <span className="t-f">┌</span>
          </legend>
          {row.lines.map((l, i) => (
            <div className="gx-row" key={i} style={hang(l, true)}>
              <Segs line={l} onRun={onRun} />
            </div>
          ))}
        </fieldset>
      );
    default: {
      const segs = row.cut === undefined ? row.segs : cutSegs(row.segs, row.cut);
      return (
        <div className={row.only ? `gx-row gx-only-${row.only}` : "gx-row"} style={hang(row.segs)}>
          <Segs line={segs} onRun={onRun} />
          {row.cut !== undefined && (
            <span ref={cursorRef} className="gx-cur" aria-hidden>
              {" "}
            </span>
          )}
        </div>
      );
    }
  }
}

// ─── Command palette (⌘⇧P, like Ghostty's) ─────────────────────────────────────
interface Action {
  title: string;
  keys?: string;
  run: () => void;
}

function Palette({ actions, onClose }: { actions: Action[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? actions.filter((a) => t.split(/\s+/).every((p) => a.title.toLowerCase().includes(p))) : actions;
  }, [actions, q]);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);
  const pick = (a?: Action) => {
    if (!a) return;
    onClose();
    a.run();
  };
  return (
    <div className="gx-pal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gx-pal" role="dialog" aria-label="Command palette">
        <input
          className="gx-pal-input"
          autoFocus
          value={q}
          placeholder="Execute a command…"
          aria-label="Search commands"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, list.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(list[sel]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onClose();
            }
          }}
        />
        <ul ref={listRef} className="gx-pal-list" role="listbox" aria-label="Commands">
          {list.map((a, i) => (
            <li
              key={a.title}
              data-i={i}
              role="option"
              aria-selected={i === sel}
              className="gx-pal-item"
              onMouseMove={() => setSel(i)}
              onClick={() => pick(a)}
            >
              <span>{a.title}</span>
              {a.keys && <kbd>{a.keys}</kbd>}
            </li>
          ))}
          {list.length === 0 && <li className="gx-pal-empty">No matching commands</li>}
        </ul>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function TerminalPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(FIRST_BOOT);
  // drop in only when opened from another page; when the page loads directly, its HTML already has the window
  const [drop] = useState(() => typeof document !== "undefined" && !document.querySelector(".gx"));
  const [busy, setBusy] = useState(true);
  const [running, setRunning] = useState("");
  const [input, setInput] = useState("");
  const [caret, setCaret] = useState<[number, number]>([0, 0]);
  const [history, setHistory] = useState<string[]>(readHistory); // newest first
  const [hist, setHist] = useState<{ i: number; prefix: string; saved: string }>({ i: -1, prefix: "", saved: "" });
  const [chips, setChips] = useState<string[]>(DEFAULT_CHIPS);
  const [prompt, setPrompt] = useState<{ time: string; err: boolean; dur?: string }>({ time: "", err: false });
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);
  const [palette, setPalette] = useState(false);
  const [full, setFull] = useState(false);
  const [leaving, setLeaving] = useState<"" | "close" | "min">("");
  const [focused, setFocused] = useState(false);
  const [toast, setToast] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);
  const flyRef = useRef<HTMLCanvasElement>(null);
  const queue = useRef<Item[]>([]);
  const timer = useRef<number | null>(null);
  const typing = useRef<{ id: number; n: number; total: number } | null>(null);
  const stick = useRef(true);
  const started = useRef(0);
  const cmdStart = useRef(0);
  const booted = useRef(false);
  const pendingCaret = useRef<number | null>(null);
  const lastCursor = useRef<{ x: number; y: number; w: number; h: number; busy: boolean } | null>(null);
  const trail = useRef<{ from: [number, number]; to: [number, number]; head: number; t0: number } | null>(null);
  const toastTimer = useRef<number | null>(null);

  // ── output queue ──────────────────────────────────────────────────────────────
  const append = useCallback((add: Row[]) => {
    setRows((r) => {
      const next = r.concat(add);
      return next.length > MAX_ROWS ? next.slice(next.length - MAX_ROWS) : next;
    });
  }, []);

  /** The command finished: starship draws a new prompt, with its time and the last command's duration. */
  const done = useCallback(() => {
    const ms = Date.now() - cmdStart.current;
    const dur = cmdStart.current && ms >= 2000 ? `${Math.round(ms / 1000)}s` : undefined;
    cmdStart.current = 0;
    setBusy(false);
    setRunning("");
    setPrompt((p) => ({ time: clock(), err: p.err, dur }));
  }, []);

  const navigate = useCallback((href: string) => router.push(href), [router]);

  const leave = useCallback(
    (how: "close" | "min" = "close") => {
      const go = () => {
        let sameSite = false;
        try {
          sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin;
        } catch {}
        if (sameSite && window.history.length > 1) router.back();
        else router.push("/");
      };
      if (reducedMotion()) return go();
      setLeaving(how);
      window.setTimeout(go, how === "min" ? 300 : 150);
    },
    [router],
  );

  // The writer: takes items off the queue one at a time and types the agents' answers.
  const step = useCallback(() => {
    const tick = () => {
      timer.current = null;
      const q = queue.current;
      const head = q[0];
      if (!head) {
        done();
        return;
      }
      if (head.kind === "pause") {
        q.shift();
        timer.current = window.setTimeout(tick, head.ms);
        return;
      }
      if (head.kind === "go") {
        q.shift();
        navigate(head.href);
        timer.current = window.setTimeout(tick, 0);
        return;
      }
      if (head.kind === "line" && head.typed) {
        const t = typing.current;
        if (!t || t.id !== head.id) {
          typing.current = { id: head.id, n: 0, total: segLen(head.segs) };
          append([{ ...head, cut: 0 }]);
        } else {
          t.n += Math.max(2, Math.ceil(t.total / 60));
          const fin = t.n >= t.total;
          const n = fin ? undefined : t.n;
          setRows((r) => r.map((x) => (x.id === t.id && x.kind === "line" ? { ...x, cut: n } : x)));
          if (fin) {
            typing.current = null;
            q.shift();
          }
        }
        timer.current = window.setTimeout(tick, 16);
        return;
      }
      q.shift();
      append([head]);
      const empty = head.kind === "line" && segLen(head.segs) === 0;
      timer.current = window.setTimeout(tick, empty ? 10 : head.kind === "line" ? 22 : 90);
    };
    tick();
  }, [append, navigate, done]);

  const pump = useCallback(() => {
    if (timer.current !== null) return;
    setBusy(true);
    timer.current = window.setTimeout(step, 0);
  }, [step]);

  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  /** Writes everything still queued at once. */
  const flush = useCallback(() => {
    if (timer.current === null && queue.current.length === 0) return;
    stopTimer();
    const t = typing.current;
    typing.current = null;
    const add: Row[] = [];
    let go: string | null = null;
    for (const it of queue.current) {
      if (it.kind === "pause") continue;
      if (it.kind === "go") go = it.href;
      else if (!(t && it.id === t.id)) add.push(it.kind === "line" && it.typed ? { ...it, cut: undefined } : it);
    }
    queue.current = [];
    setRows((r) => {
      const fixed = t ? r.map((x) => (x.id === t.id && x.kind === "line" ? { ...x, cut: undefined } : x)) : r;
      const next = fixed.concat(add);
      return next.length > MAX_ROWS ? next.slice(next.length - MAX_ROWS) : next;
    });
    done();
    if (go) navigate(go);
  }, [navigate, done]);

  /** ctrl+c: stop the agents where they are. */
  const cancel = useCallback(() => {
    stopTimer();
    const t = typing.current;
    typing.current = null;
    queue.current = [];
    if (t) setRows((r) => r.map((x) => (x.id === t.id && x.kind === "line" ? { ...x, segs: cutSegs(x.segs, t.n), cut: undefined } : x)));
    append([ln(f("^C"))]);
    setPrompt((p) => ({ ...p, err: true }));
    done();
  }, [append, done]);

  const enqueue = useCallback(
    (items: Item[]) => {
      queue.current.push(...items);
      if (reducedMotion()) {
        // Nothing to animate: write it all now.
        timer.current = 1;
        flush();
      } else pump();
    },
    [flush, pump],
  );

  const saveLook = useCallback((next: Look) => {
    setLook(next);
    try {
      sessionStorage.setItem(LOOK_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const clearScreen = useCallback(() => {
    stopTimer();
    queue.current = [];
    typing.current = null;
    setRows([]);
    done();
  }, [done]);

  const boot = useCallback(() => {
    enqueue(bootItems(coarse() || window.innerWidth < 640, started.current));
  }, [enqueue]);

  // ── running a command ─────────────────────────────────────────────────────────
  const submit = useCallback(
    (raw: string) => {
      flush();
      stick.current = true;
      const trimmed = raw.trim();
      append([{ id: nextId(), kind: "prompt", text: raw.replace(/\s+$/, ""), time: prompt.time, err: prompt.err, dur: prompt.dur }]);
      setInput("");
      setCaret([0, 0]);
      setHist({ i: -1, prefix: "", saved: "" });
      let h = history;
      if (trimmed && history[0] !== trimmed) {
        h = [trimmed, ...history.filter((x) => x !== trimmed)].slice(0, 200);
        setHistory(h);
        try {
          sessionStorage.setItem(HISTORY_KEY, JSON.stringify(h));
        } catch {}
      }
      if (!trimmed) {
        setPrompt({ time: clock(), err: false });
        return;
      }
      cmdStart.current = Date.now();
      const { items, fx, ok } = exec(trimmed, {
        history: h,
        started: started.current,
        modified: Date.parse(document.lastModified) || Date.now(),
        bg: look.bg,
        fireflies: look.fireflies,
        narrow: window.innerWidth < 640,
      });
      setPrompt((p) => ({ ...p, err: !ok }));
      setRunning(trimmed.split(/\s+/)[0]);

      // An agent's follow-up questions become the suggestion chips.
      const asks = items.flatMap((it) =>
        it.kind === "line" ? it.segs.filter((s) => s.run?.startsWith("ask ")).map((s) => s.run as string) : [],
      );
      setChips(asks.length ? [...asks.slice(0, 3), "help"] : DEFAULT_CHIPS);

      if (fx?.clear) return clearScreen();
      if (fx?.reboot) {
        clearScreen();
        return boot();
      }
      if (fx?.bg !== undefined || fx?.fireflies !== undefined) {
        saveLook({ bg: fx.bg ?? look.bg, fireflies: fx.fireflies ?? look.fireflies });
      }
      // Opened here, inside the key press or tap, so phones don't block it as a popup.
      if (fx?.open) window.open(fx.open, "_blank", "noopener");
      const tail: Item[] = fx?.go ? [{ kind: "pause", ms: 260 }, { kind: "go", href: fx.go }] : [];
      enqueue([...items, ...tail]);
      if (fx?.exit) window.setTimeout(() => leave("close"), reducedMotion() ? 0 : 450);
    },
    [append, boot, clearScreen, enqueue, flush, history, leave, look, prompt, saveLook],
  );

  const focusInput = useCallback(() => inputRef.current?.focus({ preventScroll: true }), []);

  const showToast = useCallback((t: string) => {
    setToast(t);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 1400);
  }, []);

  const copy = useCallback(
    async (what: string) => {
      // "copy:text:…" copies the text itself, "copy:/path" fetches that file and copies its contents.
      try {
        const text = what.startsWith("text:") ? what.slice(5) : await fetch(what).then((r) => (r.ok ? r.text() : Promise.reject()));
        await navigator.clipboard.writeText(text);
        showToast("copied");
      } catch {
        showToast("couldn't copy");
      }
    },
    [showToast],
  );

  const runFromClick = useCallback(
    (cmd: string) => {
      if (cmd.startsWith(COPY)) return void copy(cmd.slice(COPY.length));
      submit(cmd);
      // On phones, a tap shouldn't pop the keyboard open.
      if (!coarse()) focusInput();
    },
    [submit, focusInput, copy],
  );

  const jumpPrompt = useCallback((dir: -1 | 1) => {
    const out = outRef.current;
    if (!out) return;
    const prompts = Array.from(out.querySelectorAll<HTMLElement>("[data-prompt]"));
    const top = out.scrollTop;
    const target = dir < 0 ? prompts.filter((p) => p.offsetTop < top - 4).pop() : prompts.find((p) => p.offsetTop > top + 4);
    stick.current = false;
    if (target) out.scrollTo({ top: target.offsetTop - 8, behavior: reducedMotion() ? "auto" : "smooth" });
    else if (dir > 0) {
      stick.current = true;
      out.scrollTo({ top: out.scrollHeight });
    }
  }, []);


  const actions = useMemo<Action[]>(
    () => [
      { title: "Clear Screen", keys: "⌘K", run: clearScreen },
      { title: "Jump to Previous Prompt", keys: "⌘⇧↑", run: () => jumpPrompt(-1) },
      { title: "Jump to Next Prompt", keys: "⌘⇧↓", run: () => jumpPrompt(1) },
      { title: full ? "Exit Full Screen" : "Toggle Full Screen", keys: "⌃⌘F", run: () => setFull((v) => !v) },
      { title: "Show Welcome Screen (fuji)", run: () => runFromClick("fuji") },
      { title: "Keyboard Shortcuts (keys)", run: () => runFromClick("keys") },
      { title: "About This Terminal (matcha)", run: () => runFromClick("matcha") },
      { title: "Get This Config (download)", run: () => runFromClick("config") },
      { title: "Ask the Agents…", run: () => runFromClick("ask") },
      { title: `Fireflies: ${look.fireflies ? "Off" : "On"}`, run: () => runFromClick(`matcha-bg fireflies ${look.fireflies ? "off" : "on"}`) },
      ...[...PATTERNS, "none"].map((p) => ({ title: `Background: ${p}${p === look.bg ? "  ✓" : ""}`, run: () => runFromClick(`matcha-bg ${p}`) })),
      { title: "Reload Shell (exec zsh)", run: () => runFromClick("exec zsh") },
      { title: "Close Terminal", keys: "`", run: () => leave("close") },
    ],
    [clearScreen, jumpPrompt, full, runFromClick, look, leave],
  );

  // ── boot ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    started.current = Date.now();
    const id = window.setTimeout(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(LOOK_KEY) ?? "null") as Look | null;
        if (saved && typeof saved.bg === "string") setLook({ bg: saved.bg, fireflies: !!saved.fireflies });
      } catch {}
      setPrompt({ time: clock(), err: false });
      if (!booted.current) {
        // the boot screen is already on screen from the HTML: only the proverb is left to pick
        booted.current = true;
        const i = Number(document.querySelector<HTMLElement>(".gx-proverb[data-i]")?.dataset.i);
        const proverb = KOTOWAZA[i] ?? randomProverb();
        setRows((r) => r.map((x) => (x.kind === "fetch" && !x.proverb ? { ...x, proverb } : x)));
        done();
      } else if (queue.current.length) pump();
      else done();
    }, 0);
    if (!coarse()) inputRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearTimeout(id);
      stopTimer();
    };
  }, [pump, done]);

  // Keep the window inside the visible area when the on-screen keyboard opens.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = rootRef.current;
    if (!vv || !el) return;
    const update = () => {
      el.style.setProperty("--vv-h", `${vv.height}px`);
      el.style.setProperty("--vv-top", `${vv.offsetTop}px`);
      const out = outRef.current;
      if (out && stick.current) out.scrollTop = out.scrollHeight;
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  // Follow the output, unless the visitor scrolled up to read.
  useLayoutEffect(() => {
    const out = outRef.current;
    if (out && stick.current) out.scrollTop = out.scrollHeight;
  }, [rows, busy, input]);

  // Put the caret where a programmatic edit (history, completion) left it.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el && pendingCaret.current !== null) {
      el.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  });

  // ── the cursor trail: his matcha-trail.glsl, on a canvas ─────────────────────
  useLayoutEffect(() => {
    const cur = cursorRef.current;
    const pane = paneRef.current;
    if (!cur || !pane || !cur.isConnected) {
      lastCursor.current = null;
      return;
    }
    const pr = pane.getBoundingClientRect();
    const r = cur.getBoundingClientRect();
    const now = { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height, busy };
    const prev = lastCursor.current;
    lastCursor.current = now;
    if (!prev || reducedMotion() || (prev.busy && now.busy)) return;
    const pc: [number, number] = [prev.x + prev.w / 2, prev.y + prev.h / 2];
    const cc: [number, number] = [now.x + now.w / 2, now.y + now.h / 2];
    const jump = Math.hypot(cc[0] - pc[0], cc[1] - pc[1]);
    if (jump > Math.max(now.w, now.h * 0.5) * 1.6) trail.current = { from: pc, to: cc, head: now.h * 0.32, t0: performance.now() };
  });

  useEffect(() => {
    let raf = 0;
    let drawn = false;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = trailRef.current;
      const pane = paneRef.current;
      const tr = trail.current;
      if (!cv || !pane || (!tr && !drawn)) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const W = pane.clientWidth;
      const H = pane.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawn = false;
      if (!tr) return;
      const t = (performance.now() - tr.t0) / 220;
      if (t >= 1) {
        trail.current = null;
        return;
      }
      // easeOutCubic: the tail catches up with the head as the trail fades
      const ease = 1 - Math.pow(1 - t, 3);
      const tail: [number, number] = [tr.from[0] + (tr.to[0] - tr.from[0]) * ease, tr.from[1] + (tr.to[1] - tr.from[1]) * ease];
      const len = Math.hypot(tr.to[0] - tail[0], tr.to[1] - tail[1]);
      const steps = Math.max(2, Math.min(120, Math.ceil(len / 1.5)));
      ctx.globalAlpha = 0.55 * (1 - ease);
      ctx.fillStyle = CURSOR;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const x = tail[0] + (tr.to[0] - tail[0]) * k;
        const yy = tail[1] + (tr.to[1] - tail[1]) * k;
        const rr = 0.5 + (tr.head - 0.5) * k;
        ctx.moveTo(x + rr, yy);
        ctx.arc(x, yy, rr, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
      drawn = true;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ── 蛍 fireflies: his fireflies.glsl, on a canvas ──────────────────────────────
  useEffect(() => {
    if (!look.fireflies) return;
    const hash = (n: number) => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    const sm = (a: number, b2: number, v: number) => {
      const k = Math.min(1, Math.max(0, (v - a) / (b2 - a)));
      return k * k * (3 - 2 * k);
    };
    let raf = 0;
    const t0 = performance.now();
    const still = reducedMotion();
    let last = -Infinity;
    const draw = (now = performance.now()) => {
      // they drift over seconds, so 30 frames a second looks the same and halves the work on a phone
      if (!still && now - last < 1000 / 31) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = now;
      const cv = flyRef.current;
      const pane = paneRef.current;
      if (!cv || !pane) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const W = pane.clientWidth;
      const H = pane.clientHeight;
      if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr);
      if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      const t = still ? 2 : (performance.now() - t0) / 1000;
      const aspect = W / H;
      for (let i = 0; i < 12; i++) {
        const sp = 0.05 + 0.06 * hash(i + 3);
        const dx = (Math.sin(t * sp + i * 2.1) + 0.5 * Math.sin(t * sp * 2.3 + i)) * 0.06;
        const dy = (Math.cos(t * sp * 1.3 + i * 1.7) + 0.5 * Math.sin(t * sp * 1.9 + i * 3)) * 0.06;
        const x = ((0.3 + 0.7 * hash(i + 1)) * aspect + dx) * H;
        const yy = H - (0.05 + 0.55 * hash(i + 7) + dy) * H;
        const period = 3 + 4 * hash(i + 11);
        const ph = (t / period + hash(i + 5)) % 1;
        const blink = still ? 0.6 : sm(0, 0.25, ph) * (1 - sm(0.35, 0.75, ph));
        if (blink <= 0.01) continue;
        const r = 0.01 * H * (0.7 + 0.6 * hash(i + 13));
        const glow = ctx.createRadialGradient(x, yy, 0, x, yy, r * 4.4);
        glow.addColorStop(0, `rgba(182,224,127,${0.33 * blink})`);
        glow.addColorStop(1, "rgba(182,224,127,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 4.4, yy - r * 4.4, r * 8.8, r * 8.8);
        const core = ctx.createRadialGradient(x, yy, 0, x, yy, r * 0.7);
        core.addColorStop(0, `rgba(242,255,204,${0.55 * blink})`);
        core.addColorStop(1, "rgba(242,255,204,0)");
        ctx.fillStyle = core;
        ctx.fillRect(x - r, yy - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over";
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const cv = flyRef.current;
    return () => {
      cancelAnimationFrame(raf);
      cv?.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
    };
  }, [look.fireflies]);

  // ── keys that work anywhere in the window ─────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && e.shiftKey && k === "p") {
        e.preventDefault();
        setPalette((v) => !v);
        return;
      }
      if (palette) return;
      if (e.metaKey && !e.shiftKey && k === "k") {
        e.preventDefault();
        clearScreen();
        return;
      }
      if (mod && e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        jumpPrompt(e.key === "ArrowUp" ? -1 : 1);
        return;
      }
      if (e.ctrlKey && e.metaKey && k === "f") {
        e.preventDefault();
        setFull((v) => !v);
        return;
      }
      if (e.ctrlKey && e.code === "Backquote") {
        e.preventDefault();
        leave("close");
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      if (el === inputRef.current) return;
      if (e.key === "`") {
        e.preventDefault();
        leave("close");
        return;
      }
      if (e.key.length === 1 && !(el instanceof HTMLButtonElement && e.key === " ")) focusInput();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [palette, clearScreen, jumpPrompt, leave, focusInput]);

  // ── the prompt line ───────────────────────────────────────────────────────────
  const suggestion = useMemo(
    () => (caret[0] === input.length && caret[1] === input.length ? suggest(input, history) : ""),
    [input, caret, history],
  );

  const setInputAt = (value: string, pos = value.length) => {
    setInput(value);
    setCaret([pos, pos]);
    pendingCaret.current = pos;
  };
  const readCaret = () => {
    const el = inputRef.current;
    if (el) setCaret([el.selectionStart ?? 0, el.selectionEnd ?? 0]);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const atEnd = el.selectionStart === input.length && el.selectionEnd === input.length;
    if (e.key === "Enter") {
      e.preventDefault();
      submit(input);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const { value, options } = complete(input);
      if (value !== input) setInputAt(value);
      else if (options.length > 1) {
        stick.current = true;
        append([
          { id: nextId(), kind: "prompt", text: input, time: prompt.time, err: prompt.err },
          ln(...options.flatMap((o, i): Seg[] => [f(i ? "   " : ""), { t: o.split(" ").pop() as string, run: o, tone: "g" }])),
        ]);
      }
    } else if ((e.key === "ArrowRight" || e.key === "End" || (e.ctrlKey && e.key === "e")) && atEnd && suggestion) {
      e.preventDefault();
      setInputAt(input + suggestion);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      // up-line-or-beginning-search: only the history that starts with what you typed
      e.preventDefault();
      const prefix = hist.i === -1 ? input : hist.prefix;
      const saved = hist.i === -1 ? input : hist.saved;
      if (e.key === "ArrowUp") {
        for (let i = hist.i + 1; i < history.length; i++) {
          if (history[i].startsWith(prefix) && history[i] !== input) {
            setHist({ i, prefix, saved });
            return setInputAt(history[i]);
          }
        }
      } else {
        for (let i = hist.i - 1; i >= 0; i--) {
          if (history[i].startsWith(prefix)) {
            setHist({ i, prefix, saved });
            return setInputAt(history[i]);
          }
        }
        if (hist.i !== -1) {
          setHist({ i: -1, prefix: "", saved: "" });
          setInputAt(saved);
        }
      }
    } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
      if (window.getSelection()?.toString()) return;
      e.preventDefault();
      append([{ id: nextId(), kind: "prompt", text: input + "^C", time: prompt.time, err: prompt.err }]);
      setInputAt("");
      setPrompt({ time: clock(), err: true });
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      clearScreen();
    } else if (e.key === "`" && input === "") {
      e.preventDefault();
      leave("close");
    } else if (e.key === "Escape") {
      setInputAt("");
    }
  };

  // While the agents write: ctrl+c stops them, Enter or Esc finishes, typing starts the next command.
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (palette) return;
      if (e.ctrlKey && e.key.toLowerCase() === "c" && !window.getSelection()?.toString()) {
        e.preventDefault();
        cancel();
      } else if (e.key === "Escape" || e.key === "Enter") flush();
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== "`") {
        // Typing while the agents write: finish their output and start the next command.
        e.preventDefault();
        flush();
        setInputAt(e.key);
        window.setTimeout(focusInput, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, palette, cancel, flush, focusInput]);

  /** The line you type, coloured like zsh-syntax-highlighting, with a block cursor and the grey suggestion. */
  const mirror = useMemo(() => {
    const chars: { ch: string; c?: string }[] = [];
    for (const s of highlight(input)) for (const ch of s.t) chars.push({ ch, c: cls(s) });
    const [s0, s1] = caret[0] <= caret[1] ? caret : [caret[1], caret[0]];
    const collapsed = s0 === s1;
    const pieces: React.ReactNode[] = [];
    let i = 0;
    while (i < chars.length) {
      if (collapsed && i === s0) {
        pieces.push(
          <span key={`c${i}`} ref={cursorRef} className={`gx-cur ${chars[i].c ?? ""}`}>
            {chars[i].ch}
          </span>,
        );
        i++;
        continue;
      }
      const inSel = i >= s0 && i < s1;
      let j = i + 1;
      // group runs with the same colour and selection state
      while (j < chars.length && chars[j].c === chars[i].c && (j >= s0 && j < s1) === inSel && !(collapsed && j === s0)) j++;
      pieces.push(
        <span key={`p${i}`} className={[chars[i].c, inSel ? "gx-sel" : ""].join(" ").trim() || undefined}>
          {chars
            .slice(i, j)
            .map((x) => x.ch)
            .join("")}
        </span>,
      );
      i = j;
    }
    if (collapsed && s0 >= chars.length) {
      pieces.push(
        <span key="end" ref={cursorRef} className={`gx-cur${suggestion ? " gx-cur-sug" : ""}`}>
          {suggestion ? suggestion[0] : " "}
        </span>,
      );
      if (suggestion.length > 1) pieces.push(<span key="sug" className="gx-sug">{suggestion.slice(1)}</span>);
    }
    return pieces;
  }, [input, caret, suggestion]);

  const completions = input.trim() ? candidates(input).filter((c) => c !== input.trim()).slice(0, 6) : [];
  const showing = completions.length ? completions : chips;
  const pattern = look.bg !== "none" ? `/terminal/patterns/${look.bg}.png` : null;
  const title = busy && running ? running : "~";

  return (
    <div ref={rootRef} className="gx" data-drop={drop || undefined} data-full={full || undefined} data-leaving={leaving || undefined}>
      <div className="gx-desk" aria-hidden>
        <div className="gx-desk-orb" />
      </div>
      <h1 className="gx-sr">Terminal</h1>

      <div className="gx-win">
        <header className="gx-titlebar" onDoubleClick={() => setFull((v) => !v)}>
          <div className="gx-lights">
            <button type="button" className="gx-light gx-l-close" aria-label="Close the terminal" onClick={() => leave("close")}>
              <i aria-hidden>×</i>
            </button>
            <button type="button" className="gx-light gx-l-min" aria-label="Minimise the terminal" onClick={() => leave("min")}>
              <i aria-hidden>−</i>
            </button>
            <button
              type="button"
              className="gx-light gx-l-zoom"
              aria-label={full ? "Exit full screen" : "Full screen"}
              onClick={() => setFull((v) => !v)}
            >
              <i aria-hidden>{full ? "↙" : "↗"}</i>
            </button>
          </div>
          <div className="gx-tab">
            <GhostIcon />
            <span className="gx-tab-title">{title}</span>
          </div>
          <div className="gx-tb-right">
            <span className="gx-toast" data-on={toast ? "" : undefined} role="status">
              {toast}
            </span>
            <button type="button" className="gx-tb-btn" onClick={() => setPalette(true)} aria-label="Open the command palette">
              ⌘⇧P
            </button>
          </div>
        </header>

        <div
          ref={paneRef}
          className="gx-pane"
          onMouseUp={() => {
            const sel = window.getSelection();
            const text = sel?.toString() ?? "";
            if (!text.trim() || !sel?.anchorNode || !outRef.current?.contains(sel.anchorNode)) return;
            if (document.activeElement === inputRef.current && sel.anchorNode === inputRef.current?.parentNode) return;
            // copy-on-select = clipboard
            navigator.clipboard?.writeText(text).then(
              () => showToast("copied"),
              () => {},
            );
          }}
        >
          <div className="gx-pattern" style={pattern ? { backgroundImage: `image-set(url("${pattern}") 2x)` } : undefined} aria-hidden />
          <canvas ref={flyRef} className="gx-canvas" aria-hidden />
          <div
            ref={outRef}
            className="gx-out"
            role="log"
            aria-live="polite"
            aria-busy={busy}
            aria-label="Terminal output"
            onClick={(e) => {
              if ((e.target as Element).closest("a,button,textarea")) return;
              if (window.getSelection()?.toString()) return;
              focusInput();
            }}
            onScroll={() => {
              const out = outRef.current;
              if (out) stick.current = out.scrollHeight - out.scrollTop - out.clientHeight < 48;
            }}
          >
            {rows.map((row) => (
              <RowView key={row.id} row={row} onRun={runFromClick} cursorRef={cursorRef} />
            ))}
            {busy && !rows.some((r) => r.kind === "line" && r.cut !== undefined) && (
              <div className="gx-row">
                <span ref={cursorRef} className="gx-cur" aria-hidden>
                  {" "}
                </span>
              </div>
            )}
            <div className="gx-live" hidden={busy}>
              <Prompt time={prompt.time} err={prompt.err} dur={prompt.dur}>
                <span className="gx-edit" data-focused={focused || undefined}>
                  <span className="gx-mirror" aria-hidden>
                    {mirror}
                  </span>
                  <textarea
                    ref={inputRef}
                    className="gx-input"
                    value={input}
                    rows={1}
                    onChange={(e) => {
                      setInput(e.target.value.replace(/\n/g, ""));
                      setCaret([e.target.selectionStart, e.target.selectionEnd]);
                      setHist({ i: -1, prefix: "", saved: "" });
                    }}
                    onSelect={readCaret}
                    onKeyUp={readCaret}
                    onClick={readCaret}
                    onKeyDown={onKeyDown}
                    onFocus={() => {
                      setFocused(true);
                      readCaret();
                    }}
                    onBlur={() => setFocused(false)}
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    enterKeyHint="send"
                    aria-label="Command. Type help, or ask a question."
                  />
                </span>
              </Prompt>
            </div>
          </div>
          <canvas ref={trailRef} className="gx-canvas" aria-hidden />
        </div>

        <div className="gx-chips" role="group" aria-label={completions.length ? "Completions" : "Suggestions"}>
          {showing.map((c) => (
            <button
              key={c}
              type="button"
              className="gx-chip"
              onClick={() => {
                if (completions.length) {
                  setInputAt(c + " ");
                  focusInput();
                } else runFromClick(c);
              }}
            >
              {c.startsWith("ask ") ? (
                <>
                  <b>ask</b> {c.slice(4).toLowerCase()}
                </>
              ) : (
                c
              )}
            </button>
          ))}
        </div>

        {palette && (
          <Palette
            actions={actions}
            onClose={() => {
              setPalette(false);
              focusInput();
            }}
          />
        )}
      </div>

      <div className="gx-hint">
        <span className="gx-hint-dot" aria-hidden />
        <span>
          <b lang="ja">抹茶の夜</b> Florian&apos;s own Ghostty setup
        </span>
        <span className="gx-hint-sep" aria-hidden />
        <button type="button" onClick={() => runFromClick("config")}>
          get my config
        </button>
        <button type="button" onClick={() => setPalette(true)}>
          <kbd>⌘⇧P</kbd> actions
        </button>
        <button type="button" onClick={() => leave("close")}>
          <kbd>`</kbd> close
        </button>
      </div>
    </div>
  );
}
