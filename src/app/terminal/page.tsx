"use client";

// The hidden terminal: press ` on any page. A small fake shell where the site's agents
// boot the session, stream output in and answer questions from their notes.
// Commands and their facts live in ./commands.ts.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AGENTS,
  bootItems,
  candidates,
  cmdRow,
  complete,
  exec,
  fetchFacts,
  f,
  ln,
  type Item,
  type Row,
  type Seg,
} from "./commands";

const AGENT_COLORS = ["#ff8a3d", "#ff5a5f", "#ffd23f", "#2be38a", "#3d8bff"];
const DEFAULT_CHIPS = ["help", "whoami", "ls", "projects", "ask what is he building?", "neofetch", "agents", "exit"];
const MAX_ROWS = 800;
const HISTORY_KEY = "tm-history";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/** This tab's earlier commands, so ↑ still works after visiting another page. Never rendered, so it can't cause a hydration mismatch. */
function readHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const h: unknown = JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(h) ? h.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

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

// ─── Rendering ─────────────────────────────────────────────────────────────────
function SegView({ s, onRun }: { s: Seg; onRun: (cmd: string) => void }) {
  if (s.run) {
    const cmd = s.run;
    return (
      <button type="button" className="tm-run" onClick={() => onRun(cmd)}>
        {s.t}
      </button>
    );
  }
  if (s.href) {
    const external = /^https?:/.test(s.href);
    return (
      <a className="tm-link" href={s.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        {s.t}
      </a>
    );
  }
  if (s.pill) {
    return (
      <span className="tm-pill" style={{ background: s.color }}>
        {s.t}
      </span>
    );
  }
  return <span className={s.tone && s.tone !== "fg" ? `t-${s.tone}` : undefined}>{s.t}</span>;
}

function RowView({ row, onRun }: { row: Row; onRun: (cmd: string) => void }) {
  switch (row.kind) {
    case "cmd":
      return (
        <div className="tm-row tm-cmd">
          <span className="tm-ps" aria-hidden>
            florian@braunf<b>:</b>~$
          </span>
          <span className="tm-sr">command: </span>
          {row.text}
        </div>
      );
    case "banner":
      return (
        <div className="tm-banner" aria-hidden>
          <span className="tm-giant">TERMINAL</span>
          <div className="tm-sub">Florian Braùn · agent shell</div>
        </div>
      );
    case "neofetch":
      return (
        <div className="tm-fetch">
          <div className="tm-orb" aria-hidden />
          <div className="tm-facts">
            <div>
              <span className="t-g">florian</span>
              <span className="t-f">@</span>
              <span className="t-g">braunf.com</span>
            </div>
            <div className="t-f">{"─".repeat(22)}</div>
            {fetchFacts(row.uptime).map(([k, v]) => (
              <div key={k}>
                <span className="t-g">{k.padEnd(11)}</span>
                <span className="t-d">{v}</span>
              </div>
            ))}
            <div className="tm-swatches" aria-hidden>
              {["#070908", "#1d231f", "#6c6a73", "#a3a1a8", "#f3f1ee", "#2be38a", "#3d8bff", "#a78bfa", "#ffd23f", "#ff5a5f"].map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </div>
          </div>
        </div>
      );
    default: {
      const segs = row.cut === undefined ? row.segs : cutSegs(row.segs, row.cut);
      return (
        <div className="tm-row">
          {segs.map((s, i) => (
            <SegView key={i} s={s} onRun={onRun} />
          ))}
          {row.cut !== undefined && <span className="tm-caret" aria-hidden />}
        </div>
      );
    }
  }
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function TerminalPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>(readHistory); // newest first
  const [histIdx, setHistIdx] = useState(-1);
  const [saved, setSaved] = useState("");
  const [chips, setChips] = useState<string[]>(DEFAULT_CHIPS);

  const rootRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queue = useRef<Item[]>([]);
  const timer = useRef<number | null>(null);
  const typing = useRef<{ id: number; n: number; total: number } | null>(null);
  const stick = useRef(true);
  const started = useRef(0);
  const booted = useRef(false);

  const append = useCallback((add: Row[]) => {
    setRows((r) => {
      const next = r.concat(add);
      return next.length > MAX_ROWS ? next.slice(next.length - MAX_ROWS) : next;
    });
  }, []);

  const navigate = useCallback((href: string) => router.push(href), [router]);

  /** Back to the page the visitor came from, or home. */
  const leave = useCallback(() => {
    let sameSite = false;
    try {
      sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin;
    } catch {}
    if (sameSite && window.history.length > 1) router.back();
    else router.push("/");
  }, [router]);

  // The writer: takes items off the queue one at a time and types the answers.
  const step = useCallback(() => {
    const tick = () => {
      timer.current = null;
      const q = queue.current;
      const head = q[0];
      if (!head) {
        setBusy(false);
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
          const done = t.n >= t.total;
          const n = done ? undefined : t.n;
          setRows((r) => r.map((x) => (x.id === t.id && x.kind === "line" ? { ...x, cut: n } : x)));
          if (done) {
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
      timer.current = window.setTimeout(tick, empty ? 10 : 24);
    };
    tick();
  }, [append, navigate]);

  const pump = useCallback(() => {
    if (timer.current !== null || queue.current.length === 0) return;
    setBusy(true);
    timer.current = window.setTimeout(step, 0);
  }, [step]);

  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  /** Writes everything still queued at once. */
  const flush = useCallback(() => {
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
    setBusy(false);
    if (go) navigate(go);
  }, [navigate]);

  /** ctrl+c: stop the agents where they are. */
  const cancel = useCallback(() => {
    stopTimer();
    const t = typing.current;
    typing.current = null;
    queue.current = [];
    if (t) {
      setRows((r) => r.map((x) => (x.id === t.id && x.kind === "line" ? { ...x, segs: cutSegs(x.segs, t.n), cut: undefined } : x)));
    }
    append([ln(f("^C"))]);
    setBusy(false);
  }, [append]);

  const enqueue = useCallback(
    (items: Item[]) => {
      queue.current.push(...items);
      if (reducedMotion()) flush();
      else pump();
    },
    [flush, pump],
  );

  const submit = useCallback(
    (raw: string) => {
      flush();
      stick.current = true;
      const trimmed = raw.trim();
      append([cmdRow(trimmed)]);
      setInput("");
      setHistIdx(-1);
      setSaved("");
      let hist = history;
      if (trimmed && history[0] !== trimmed) {
        hist = [trimmed, ...history].slice(0, 100);
        setHistory(hist);
        try {
          sessionStorage.setItem(HISTORY_KEY, JSON.stringify(hist));
        } catch {}
      }
      const { items, fx } = exec(trimmed, { history: hist, started: started.current, narrow: false });

      // An agent's follow-up questions become the suggestion chips.
      const asks = items.flatMap((it) =>
        it.kind === "line" ? it.segs.filter((s) => s.run?.startsWith("ask ")).map((s) => s.run as string) : [],
      );
      setChips(asks.length ? [...asks.slice(0, 3), "help"] : DEFAULT_CHIPS);

      if (fx?.clear) {
        queue.current = [];
        setRows([]);
        return;
      }
      // Opened here, inside the key press or tap, so phones don't block it as a popup.
      if (fx?.open) window.open(fx.open, "_blank", "noopener");
      const tail: Item[] = fx?.go ? [{ kind: "pause", ms: 260 }, { kind: "go", href: fx.go }] : [];
      enqueue([...items, ...tail]);
      if (fx?.exit) window.setTimeout(leave, reducedMotion() ? 0 : 450);
    },
    [append, enqueue, flush, history, leave],
  );

  const runFromClick = useCallback(
    (cmd: string) => {
      submit(cmd);
      // On phones, a tap shouldn't pop the keyboard open.
      if (!coarse()) inputRef.current?.focus({ preventScroll: true });
    },
    [submit],
  );

  // Boot.
  useEffect(() => {
    started.current = Date.now();
    if (!booted.current) {
      booted.current = true;
      queue.current.push(...bootItems(coarse() || window.innerWidth < 640));
    }
    const start = window.setTimeout(() => (reducedMotion() ? flush() : pump()), 0);
    if (!coarse()) inputRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearTimeout(start);
      stopTimer();
    };
  }, [flush, pump]);

  // Keep the shell inside the visible area when the on-screen keyboard opens.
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
  }, [rows]);

  // Typing anywhere goes to the prompt; ` closes the terminal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      if (el === inputRef.current) return;
      if (e.key === "`") {
        e.preventDefault();
        leave();
        return;
      }
      if (e.key.length === 1 && !(el instanceof HTMLButtonElement && e.key === " ")) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit(input);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const { value, options } = complete(input);
      if (value !== input) setInput(value);
      else if (options.length > 1) {
        flush();
        stick.current = true;
        append([
          cmdRow(input),
          ln(...options.flatMap((o, i): Seg[] => [f(i ? "   " : ""), { t: o.split(" ").pop() as string, run: o, tone: "g" }])),
        ]);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      if (histIdx === -1) setSaved(input);
      const n = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(n);
      setInput(history[n]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx === -1) return;
      const n = histIdx - 1;
      setHistIdx(n);
      setInput(n === -1 ? saved : history[n]);
    } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
      if (window.getSelection()?.toString()) return; // let people copy
      e.preventDefault();
      if (busy) cancel();
      else {
        append([cmdRow(input + "^C")]);
        setInput("");
      }
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      flush();
      setRows([]);
    } else if (e.key === "`" && input === "") {
      e.preventDefault();
      leave();
    } else if (e.key === "Escape") {
      if (busy) flush();
      else setInput("");
    }
  };

  const onOutputClick = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("a,button")) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  const onScroll = () => {
    const out = outRef.current;
    if (out) stick.current = out.scrollHeight - out.scrollTop - out.clientHeight < 48;
  };

  const completions = input.trim() ? candidates(input).filter((c) => c !== input.trim()).slice(0, 6) : [];
  const showing = completions.length ? completions : chips;

  return (
    <div ref={rootRef} className="tm" data-busy={busy}>
      <div className="tm-grid" aria-hidden />
      <h1 className="tm-sr">Terminal</h1>

      <header className="tm-bar">
        <Link className="tm-badge" href="/" aria-label="Florian Braùn, home">
          FB
        </Link>
        <span className="tm-title">
          florian@braunf: ~ <span>— agent-sh</span>
        </span>
        <span className="tm-status">
          <span className="tm-dots" aria-hidden>
            {AGENT_COLORS.map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
          </span>
          <span className="tm-status-label">
            <b>{AGENTS}</b> agents online
          </span>
          <span className="tm-live" aria-hidden />
        </span>
        <button type="button" className="tm-exit" onClick={leave} aria-label="Exit the terminal">
          exit <kbd aria-hidden>`</kbd>
        </button>
      </header>

      <div
        ref={outRef}
        className="tm-out"
        role="log"
        aria-live="polite"
        aria-busy={busy}
        aria-label="Terminal output"
        onClick={onOutputClick}
        onScroll={onScroll}
      >
        {rows.map((row) => (
          <RowView key={row.id} row={row} onRun={runFromClick} />
        ))}
      </div>

      <div className="tm-dock">
        <div className="tm-chips" role="group" aria-label={completions.length ? "Completions" : "Suggestions"}>
          {showing.map((c) => (
            <button
              key={c}
              type="button"
              className="tm-chip"
              onClick={() => {
                if (completions.length) {
                  setInput(c + " ");
                  inputRef.current?.focus({ preventScroll: true });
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
        <form
          className="tm-prompt"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <label htmlFor="tm-input">
            <span className="tm-host">florian@braunf</span>
            <b>:</b>~$
          </label>
          <input
            id="tm-input"
            ref={inputRef}
            className="tm-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setHistIdx(-1);
              // Typing while the agents write: finish their output at once.
              if (queue.current.length) flush();
            }}
            onKeyDown={onKeyDown}
            placeholder="help, or ask anything"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            enterKeyHint="send"
          />
          <button type="submit" className="tm-go" disabled={!input.trim()} aria-label="Run">
            ↵
          </button>
        </form>
      </div>
    </div>
  );
}
