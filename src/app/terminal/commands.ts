// The terminal's commands. Every fact printed here is read from src/data/home.ts or
// src/data/agentKnowledge.ts, the same content the home page and the orb show, so the
// terminal can't drift from the rest of the site. Jokes stay jokes and say nothing about Florian.

import { ABOUT, CONTACT, FLAGSHIPS, HERO, MATRIX, NOW, PATH } from "@/data/home";
import { TOPICS, STARTER_PROMPTS, EMAIL } from "@/data/agentKnowledge";
import { respond } from "@/lib/agentEngine";

// ─── Output model ──────────────────────────────────────────────────────────────
export type Tone = "fg" | "w" | "d" | "f" | "g" | "e" | "y";

/** A run of text. `run` makes it a clickable command, `href` a link. */
export interface Seg {
  t: string;
  tone?: Tone;
  run?: string;
  href?: string;
  color?: string;
  pill?: boolean;
}

export type Row =
  | { id: number; kind: "line"; segs: Seg[]; typed?: boolean; cut?: number }
  | { id: number; kind: "cmd"; text: string }
  | { id: number; kind: "banner" }
  | { id: number; kind: "neofetch"; uptime: string };

/** Queue items: rows to write, or a pause where an agent "thinks". */
export type Item = Row | { kind: "pause"; ms: number } | { kind: "go"; href: string };

let uid = 0;
export const nextId = () => ++uid;

type SegIn = Seg | string;
const seg = (s: SegIn): Seg => (typeof s === "string" ? { t: s } : s);

export const ln = (...s: SegIn[]): Row => ({ id: nextId(), kind: "line", segs: s.map(seg) });
export const typed = (...s: SegIn[]): Row => ({ id: nextId(), kind: "line", segs: s.map(seg), typed: true, cut: 0 });
export const gap = (): Row => ln("");
export const cmdRow = (text: string): Row => ({ id: nextId(), kind: "cmd", text });

export const g = (t: string): Seg => ({ t, tone: "g" });
export const w = (t: string): Seg => ({ t, tone: "w" });
export const d = (t: string): Seg => ({ t, tone: "d" });
export const f = (t: string): Seg => ({ t, tone: "f" });
export const e = (t: string): Seg => ({ t, tone: "e" });
export const y = (t: string): Seg => ({ t, tone: "y" });
export const run = (t: string, cmd = t): Seg => ({ t, run: cmd, tone: "g" });
export const link = (t: string, href: string): Seg => ({ t, href, tone: "g" });

/** The coloured name tags the home page's agents wear. */
const AGENT_COLORS = ["#ff8a3d", "#ff5a5f", "#ffd23f", "#2be38a", "#3d8bff", "#a78bfa"];
export const AGENTS = 18;
const agentTag = (n: number): Seg => ({
  t: `agent·${String(n).padStart(2, "0")}`,
  color: AGENT_COLORS[n % AGENT_COLORS.length],
  pill: true,
});
const hashAgent = (s: string) => (Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % AGENTS) + 1;

const pad = (s: string, n: number) => (s.length >= n ? s + " " : s + " ".repeat(n - s.length));
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");

// ─── Places and links ──────────────────────────────────────────────────────────
/** Pages on this site that `cd` can go to. */
export const PLACES: Record<string, { href: string; label: string }> = {
  "~": { href: "/", label: "home" },
  "/": { href: "/", label: "home" },
  home: { href: "/", label: "home" },
  "..": { href: "/", label: "home" },
  chapters: { href: "/#chapters", label: "the orb's chapters" },
  orb: { href: "/#chapters", label: "the orb's chapters" },
  pokedex: { href: "/pokedex/", label: "the Pokédex" },
  now: { href: "/pokedex/#now", label: "Now, in the Pokédex" },
  music: { href: "/music/", label: "Beats" },
  beats: { href: "/music/", label: "Beats" },
  contact: { href: "/contact/", label: "Contact" },
};
const CD_NAMES = ["~", "chapters", "pokedex", "now", "music", "contact"];

/** Things `open` opens in a new tab: Florian's other sites, and the links the home page already uses. */
export const OPENABLE: Record<string, { href: string; label: string }> = (() => {
  const o: Record<string, { href: string; label: string }> = {
    projects: { href: "https://projects.braunf.com", label: "projects.braunf.com" },
    research: { href: "https://research.braunf.com", label: "research.braunf.com" },
    calmcampus: { href: "https://calmcampus.app", label: "calmcampus.app" },
    datacamp: { href: "https://data.braunf.com", label: "data.braunf.com" },
    mabushi: { href: "https://research.braunf.com#engineering", label: "research.braunf.com#engineering" },
  };
  for (const m of MATRIX) {
    if (!m.href) continue;
    let k = slug(m.title.replace(/^\d+\s+/, "").replace(/^Project /, ""));
    if (k === "gonomichi") k = "go";
    if (!o[k] && !/datacamp/.test(k)) o[k] = { href: m.href, label: m.href.replace(/^https:\/\//, "") };
  }
  for (const l of CONTACT.links) {
    const k = /github/.test(l.href) ? "github" : /linkedin/.test(l.href) ? "linkedin" : "huggingface";
    o[k] = { href: l.href, label: l.label };
  }
  return o;
})();
const OPEN_ALIASES: Record<string, string> = {
  cc: "calmcampus", calm: "calmcampus", data: "datacamp", lumen: "projects", gonomichi: "go",
  hf: "huggingface", gh: "github", silk: "silkworm", lab: "mabushi", iot: "mabushi", esp32: "mabushi",
};
const resolveOpen = (a: string) => OPENABLE[a] ? a : OPEN_ALIASES[a] && OPENABLE[OPEN_ALIASES[a]] ? OPEN_ALIASES[a] : null;

// ─── Files ─────────────────────────────────────────────────────────────────────
const live = PATH.filter((p) => p.live);

const FILES: Record<string, () => Row[]> = {
  "about.txt": () => [
    ln(w("Florian Braùn"), d(` · ${HERO.role}`)),
    gap(),
    ...ABOUT.paragraphs.flatMap((p) => [ln(...p.map((r) => (r.b ? w(r.t) : d(r.t)))), gap()]),
    ...ABOUT.principles.map((p) => ln(g(pad(p.title, 16)), d(p.text))),
  ],
  "now.md": () => [
    ln(f("# right now")),
    ...NOW.map((n) => ln(f(n.n + "  "), w(pad(n.title, 26)), d(n.text), f(`  [${n.tag.toLowerCase()}]`))),
  ],
  "path.log": () =>
    PATH.map((p) =>
      ln(
        p.live ? g("● ") : p.next ? y("◌ ") : f("· "),
        f(pad(p.when, 16)),
        w(p.title),
        d(` — ${p.org}`),
      ),
    ).concat([gap(), ln(g("● "), f("now  "), y("◌ "), f("next  "), f("· "), f("past"))]),
  "skills.txt": () => {
    // The skills topic is the curated list the site's agent answers from.
    const t = TOPICS.find((x) => x.id === "skills")!.answer;
    return t
      .split(/(?<=\.)\s+(?=[A-Z])/)
      .map((s) => {
        const m = s.match(/^([^:]+):\s*(.*)$/);
        return m ? ln(g(pad(m[1], 22)), d(m[2].replace(/,\s*(plus\s*)?/g, " · ").replace(/\.$/, ""))) : ln(d(s));
      });
  },
  "languages.txt": () => {
    const t = TOPICS.find((x) => x.id === "languages")!.answer;
    return t
      .replace(/\.$/, "")
      .split(/,\s*|\s+and\s+(?=[A-Z][a-z]+ is )/)
      .map((part) => ln(d(part.charAt(0).toUpperCase() + part.slice(1))));
  },
  "contact.txt": () => [
    ln(g(pad("email", 12)), link(EMAIL, `mailto:${EMAIL}`)),
    ...CONTACT.links.map((l) => ln(g(pad(/github/.test(l.href) ? "github" : /linkedin/.test(l.href) ? "linkedin" : "huggingface", 12)), link(l.label, l.href))),
    ln(g(pad("page", 12)), run("cd contact")),
    gap(),
    ln(d(CONTACT.text)),
  ],
};
const FILE_NAMES = Object.keys(FILES);
const resolveFile = (a: string) => {
  const k = a.replace(/^\.?\/?/, "").replace(/^~\//, "");
  return FILE_NAMES.find((n) => n === k || n.split(".")[0] === k) ?? null;
};

// ─── Help ──────────────────────────────────────────────────────────────────────
const HELP: [string, string, string?][][] = [
  [
    ["whoami", "who's behind this"],
    ["ls", "what's in ~/florian"],
    ["cat <file>", "read a file", "cat about"],
    ["projects", "what he builds"],
    ["path", "where he's been, where he's going"],
  ],
  [
    ["ask <question>", "the agents answer from their notes", "ask what is he building?"],
    ["agents", "what the swarm is doing"],
  ],
  [
    ["cd <page>", "go to a page on this site", "cd pokedex"],
    ["open <name>", "open a project or site in a new tab", "open research"],
    ["exit", "leave the terminal  (or press ` on an empty prompt)"],
  ],
  [
    ["neofetch", "system information"],
    ["history", "what you've typed"],
    ["clear", "clear the screen  (ctrl+l)"],
  ],
];
const HELP_TITLES = ["get to know", "ask the agents", "move around", "shell"];

export const COMMANDS = [
  "help", "whoami", "ls", "cat", "projects", "path", "ask", "agents", "cd", "open", "exit",
  "neofetch", "history", "clear", "date", "echo", "pwd", "contact", "skills", "now",
];

// ─── Agent answers ─────────────────────────────────────────────────────────────
/** Topics whose curated text is about the old site, or misfiled; the terminal answers these itself. */
function ownAnswer(topicId: string | null): string | null {
  if (topicId === "about") {
    // The shared "about" topic currently holds the Mabushi Lab text, so answer from the home page's data.
    const now = live.map((p) => `${p.title} at ${p.org}`).join(", ");
    const [tsukuba, accenture] = PATH.filter((p) => p.next);
    return `Florian Braùn is an ${HERO.role.toLowerCase()} based in Leuven, Belgium, who grew up in Luxembourg. He's in the final stretch of a BASc in Applied Computer Science at UCLL. Right now: ${now}. Next: ${accenture.title} at ${accenture.org.split(",")[0]} from ${accenture.when.replace(" →", "")}, then ${tsukuba.text.charAt(0).toLowerCase()}${tsukuba.text.slice(1)}`;
  }
  if (topicId === "agent") {
    return "We're the agents that write braunf.com. Here in the terminal we answer from a curated set of notes about Florian, not a live language model, so if we have no notes on something we'll say so instead of guessing.";
  }
  if (topicId === "site") {
    return "braunf.com is a static Next.js 16 and React 19 site with Tailwind, Framer Motion and a little WebGL. On the home page a swarm of agents writes the page as you scroll; this terminal is the easter egg behind the backtick key.";
  }
  return null;
}

const internal = (href: string) => {
  if (!href.startsWith("/")) return href;
  const [p, h] = href.split("#");
  return (p.endsWith("/") ? p : p + "/") + (h ? "#" + h : "");
};

function ask(q: string): Item[] {
  if (!q) {
    return [
      ln(d("ask the agents anything about Florian. try:")),
      ...STARTER_PROMPTS.filter((p) => !/^take me/i.test(p)).map((p) => ln(f("  › "), run(p.toLowerCase(), `ask ${p}`))),
      ln(f("  › "), run("why japanese?", "ask why japanese?")),
    ];
  }
  const r = respond(q);
  const n = hashAgent(r.topicId ?? q);
  const note = r.topicId && !/^(nav|dest):/.test(r.topicId) ? `notes/${r.topicId}.md` : "notes/";
  const out: Item[] = [ln(agentTag(n), f(`  reading ${note}`)), { kind: "pause", ms: 420 }];
  if (r.navigate) {
    out.push(typed(r.text));
    const href = internal(r.navigate.href);
    if (r.navigate.external) out.push(ln(f("→ "), link(r.navigate.label, href)));
    else out.push({ kind: "go", href });
    return out;
  }
  const own = ownAnswer(r.topicId);
  out.push(typed(own ?? r.text));
  const links = own ? [] : r.links;
  if (links.length) {
    out.push(ln(...links.flatMap((l, i): Seg[] => [f(i ? "   " : "→ "), link(l.label, internal(l.href))])));
  }
  if (r.followUps.length) {
    out.push(gap(), ...r.followUps.slice(0, 3).map((u) => ln(f("  › "), run(u.toLowerCase(), `ask ${u}`))));
  }
  return out;
}

/** Input that reads like a question goes to the agents instead of "command not found". */
export const looksLikeQuestion = (s: string) =>
  /\?\s*$/.test(s) || /^(who|what|whats|what's|where|when|why|how|does|is|can|tell|show me|take me)\b/i.test(s.trim());

// ─── Fuzzy "did you mean" ──────────────────────────────────────────────────────
function lev(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
const closest = (x: string, pool: string[]) => {
  let best = "";
  let bd = Infinity;
  for (const p of pool) {
    const dd = lev(x, p);
    if (dd < bd) [best, bd] = [p, dd];
  }
  return bd <= Math.max(1, Math.floor(x.length / 3)) ? best : null;
};

// ─── Completion ────────────────────────────────────────────────────────────────
export function candidates(input: string): string[] {
  const m = input.match(/^(\s*)(\S*)(\s+)?(.*)$/)!;
  const [, , c, sp, rest] = m;
  if (!sp) return COMMANDS.filter((x) => x.startsWith(c.toLowerCase()));
  const pool =
    c === "cat" ? FILE_NAMES : c === "open" ? Object.keys(OPENABLE) : c === "cd" ? CD_NAMES : c === "ls" ? ["projects/"] : [];
  return pool.filter((x) => x.startsWith(rest.toLowerCase())).map((x) => `${c} ${x}`);
}
export function complete(input: string): { value: string; options: string[] } {
  const opts = candidates(input);
  if (opts.length === 0) return { value: input, options: [] };
  if (opts.length === 1) return { value: opts[0] + " ", options: [] };
  let pre = opts[0];
  for (const o of opts) while (!o.startsWith(pre)) pre = pre.slice(0, -1);
  return { value: pre.length > input.length ? pre : input, options: opts };
}

// ─── Runner ────────────────────────────────────────────────────────────────────
export interface Ctx {
  history: string[];
  started: number;
  narrow: boolean;
}
export type Effect = { clear?: true; exit?: true; open?: string; go?: string };

export function uptime(started: number) {
  const s = Math.max(1, Math.round((Date.now() - started) / 1000));
  return s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`;
}

export function exec(raw: string, ctx: Ctx): { items: Item[]; fx?: Effect } {
  const line = raw.trim();
  const [head, ...restParts] = line.split(/\s+/);
  const cmd = (head ?? "").toLowerCase();
  const argRaw = restParts.join(" ");
  const arg = argRaw.toLowerCase();

  switch (cmd) {
    case "":
      return { items: [] };

    case "help":
    case "man":
    case "?":
      return {
        items: HELP.flatMap((group, i) => [
          ln(f(`# ${HELP_TITLES[i]}`)),
          ...group.map(([c, desc, example]) =>
            ln("  ", run(c, example ?? c.split(" ")[0]), " ".repeat(Math.max(1, 17 - c.length)), d(desc)),
          ),
          gap(),
        ]).concat([ln(f("tab completes · ↑↓ history · ctrl+c stops the agents · everything green is clickable"))]),
      };

    case "whoami":
      return {
        items: [
          ln(w("Florian Braùn"), d(` — ${HERO.role.toLowerCase()}`)),
          ...live.map((p) => ln(g("● "), w(p.title), d(` · ${p.org}`))),
          ...PATH.filter((p) => p.next).reverse().map((p) => ln(y("◌ "), d(`${p.title} · ${p.org} · from ${p.when.replace(" →", "")}`))),
          ...PATH.filter((p) => p.title.startsWith("BASc")).map((p) => ln(f("· "), d(`${p.title} · ${p.org} · ${p.when}`))),
          gap(),
          ln(f("more: "), run("cat about"), f("  "), run("path"), f("  "), run("projects")),
        ],
      };

    case "ls":
    case "ll":
    case "dir": {
      if (/projects/.test(arg)) return exec("projects", ctx);
      const entries = [
        ...FILE_NAMES.map((n) => run(n, `cat ${n}`)),
        { t: "projects/", run: "projects", tone: "g" as Tone },
      ];
      if (/-l|-a/.test(arg) || cmd === "ll") {
        return {
          items: [
            ln(f("total " + entries.length)),
            ...entries.map((en) => ln(f(en.t.endsWith("/") ? "drwxr-xr-x  florian  " : "-r--r--r--  florian  "), en)),
          ],
        };
      }
      return { items: [ln(...entries.flatMap((en, i) => (i ? [f("   "), en] : [en])))] };
    }

    case "cat":
    case "less":
    case "more":
    case "head": {
      if (!arg) return { items: [ln(e("cat: missing file")), ln(f("files: "), ...FILE_NAMES.flatMap((n) => [run(n, `cat ${n}`), f("  ")]))] };
      const k = resolveFile(arg);
      if (k) return { items: FILES[k]() };
      if (/projects/.test(arg)) return { items: [ln(e(`cat: ${argRaw}: Is a directory`)), ln(f("try "), run("ls projects/"))] };
      return { items: [ln(e(`cat: ${argRaw}: No such file or directory`)), ln(f("try "), run("ls"))] };
    }
    case "about":
      return exec("cat about.txt", ctx);
    case "skills":
      return exec("cat skills.txt", ctx);
    case "now":
      return exec("cat now.md", ctx);
    case "path":
    case "cv":
    case "resume":
      return exec("cat path.log", ctx);
    case "languages":
      return exec("cat languages.txt", ctx);
    case "contact":
    case "email":
    case "mail":
      return exec("cat contact.txt", ctx);

    case "projects": {
      const groups = ["AI & data", "Products", "Hardware"] as const;
      const items: Item[] = [];
      for (const gname of groups) {
        items.push(ln(f(`# ${gname.toLowerCase()}`)));
        for (const m of MATRIX.filter((x) => x.cat === gname && !/DataCamp/.test(x.title))) {
          const k = resolveOpen(slug(m.title.replace(/^Project /, "")));
          items.push(ln("  ", k ? run(m.title, `open ${k}`) : w(m.title), " ".repeat(Math.max(1, 18 - m.title.length)), d(m.text)));
        }
        items.push(gap());
      }
      const v = FLAGSHIPS[0];
      items.push(ln(f("flagship: "), w(v.title.split(" — ")[0]), f(" · "), d(v.stats.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(" · "))));
      items.push(ln(f("all of them: "), run("open projects")));
      return { items };
    }

    case "ask":
    case "agent":
    case "claude":
      return { items: ask(argRaw) };

    case "agents":
    case "ps":
    case "top":
    case "htop": {
      const jobs = [
        ["writing", "hero · “FLORIAN.”"],
        ["drawing", "card · CalmCampus"],
        ["typing", "path · Tsukuba, Oct 2027"],
        ["exploring", "matrix · hardware"],
        ["reviewing", "contrast · footer"],
        ["idle", "waiting for you to scroll"],
        ["listening", "this terminal"],
      ];
      return {
        items: [
          ln(f(pad("AGENT", 10) + pad("STATE", 11) + "TASK")),
          ...jobs.map(([st, task], i) => {
            const n = [1, 4, 7, 9, 12, 15, 18][i];
            return ln(agentTag(n), "  ", st === "listening" ? g(pad(st, 11)) : d(pad(st, 11)), f(task));
          }),
          ln(f(`…and ${AGENTS - jobs.length} more`)),
          gap(),
          ln(g("● "), d(`${AGENTS} agents online · core CORE_01 · `), f("watch them work: "), run("cd ~")),
        ],
      };
    }

    case "cd": {
      if (!arg) return { items: [ln(d("→ home"))], fx: { go: "/" } };
      const key = arg.replace(/^\/+|\/+$/g, "") || "/";
      const place = PLACES[key] ?? PLACES[arg];
      if (key === "terminal") return { items: [ln(d("you're already here."))] };
      if (place) return { items: [ln(f("→ "), d(place.label))], fx: { go: place.href } };
      const ext = resolveOpen(slug(key));
      if (ext) return { items: [ln(d(`${key} lives on its own site. `), run(`open ${ext}`))] };
      return { items: [ln(e(`cd: ${argRaw}: no such page`)), ln(f("pages: "), ...CD_NAMES.flatMap((n) => [run(n, `cd ${n}`), f("  ")]))] };
    }

    case "open":
    case "xdg-open":
    case "start": {
      const k = resolveOpen(slug(arg));
      if (!k) {
        const keys = Object.keys(OPENABLE);
        return { items: [ln(e(arg ? `open: nothing called '${argRaw}'` : "open: what should I open?")), ln(f("try: "), ...keys.flatMap((n) => [run(n, `open ${n}`), f(" ")]))] };
      }
      const o = OPENABLE[k];
      return { items: [ln(f("→ opening "), link(o.label, o.href))], fx: { open: o.href } };
    }

    case "neofetch":
    case "fastfetch":
    case "screenfetch":
      return { items: [{ id: nextId(), kind: "neofetch", uptime: uptime(ctx.started) }] };

    case "history":
      return {
        items: ctx.history.length
          ? ctx.history.slice().reverse().map((h, i) => ln(f(String(i + 1).padStart(4) + "  "), run(h)))
          : [ln(d("nothing yet."))],
      };

    case "clear":
    case "cls":
      return { items: [], fx: { clear: true } };

    case "exit":
    case "quit":
    case "logout":
    case ":q":
    case ":wq":
    case ":q!":
      return { items: [ln(d("bye. the agents will keep your seat warm."))], fx: { exit: true } };

    case "date": {
      const fmt = (tz: string) =>
        new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date());
      return { items: [ln(g(pad("Leuven", 9)), d(fmt("Europe/Brussels"))), ln(g(pad("Tsukuba", 9)), d(fmt("Asia/Tokyo")))] };
    }

    case "pwd":
      return { items: [ln(d("/home/florian"))] };

    case "echo":
      return { items: [ln(d(argRaw))] };

    case "hi":
    case "hello":
    case "hey":
    case "hallo":
    case "bonjour":
    case "konnichiwa":
    case "こんにちは":
      return { items: [ln(agentTag(4), "  ", w("hi! "), d("type "), run("help"), d(" or just ask a question."))] };

    // ── jokes ────────────────────────────────────────────────────────────────
    case "sudo":
      if (/rm/.test(arg)) return exec(argRaw, ctx);
      if (/make me a sandwich/.test(arg)) return { items: [ln(d("okay."))] };
      return { items: [ln(e("florian is not in the sudoers file. this incident will be reported to the agents."))] };
    case "rm":
      if (/-rf|-fr|--no-preserve-root/.test(arg)) return { items: [ln(agentTag(9), "  ", d("caught that. the filesystem is read-only, and so is our sense of humour."))] };
      return { items: [ln(e(`rm: cannot remove '${argRaw || "?"}': Read-only file system`))] };
    case "vim":
    case "vi":
    case "nano":
    case "emacs":
    case "code":
      return { items: [ln(d(`${cmd}: the agents do all the editing here.`)), ln(f("(and no, you don't need to know how to quit.)"))] };
    case "git":
      if (arg === "blame") return { items: [ln(d("every line: florian. a few: the agents."))] };
      if (arg.startsWith("push")) return { items: [ln(e("remote: rejected. never push to master."))] };
      if (arg === "status") return { items: [ln(d("on branch life/main · nothing to commit, working tree clean"))] };
      return { items: [ln(d("git: try "), run("git blame"), d(" or "), run("open github"))] };
    case "make":
      return { items: [ln(e(arg === "coffee" ? "make: *** No rule to make target 'coffee'. Stop." : "make: *** No targets specified. Stop."))] };
    case "ssh":
      if (arg.includes("velox")) {
        return {
          items: [
            ln(d("connecting to velox…")),
            { kind: "pause", ms: 500 },
            ln(y("warning: live strategies running.")),
            ln(e("connection closed for your own protection.")),
          ],
        };
      }
      return { items: [ln(e(`ssh: connect to host ${argRaw || "?"}: Connection refused`))] };
    case "ping":
      return { items: [ln(d("pong."))] };
    case "exit()":
    case "quit()":
      return exec("exit", ctx);

    default: {
      if (looksLikeQuestion(line)) return { items: ask(line) };
      const near = closest(cmd, COMMANDS);
      return {
        items: [
          ln(e(`command not found: ${head}`)),
          near ? ln(f("did you mean "), run(near), f("?  or "), run("help")) : ln(f("type "), run("help"), f(", or ask the agents a question.")),
        ],
      };
    }
  }
}

/** The lines the shell prints on start. */
export function bootItems(narrow: boolean): Item[] {
  return [
    { id: nextId(), kind: "banner" },
    ln(f("agent-sh 2.0 · braunf.com · read-only")),
    gap(),
    ln(g("[ ok ] "), d("agent core online"), f(" · CORE_01")),
    ln(g("[ ok ] "), d(`${AGENTS} agents spawned`)),
    ln(g("[ ok ] "), d("mounted ~/florian")),
    ln(g("[ ok ] "), d(`notes indexed`), f(` · ${TOPICS.length} topics`)),
    gap(),
    narrow
      ? ln(d("tap a suggestion below, type "), run("help"), d(", or ask a question."))
      : ln(d("type "), run("help"), d(", or just ask a question. "), f("tab completes, ↑ recalls.")),
    gap(),
  ];
}

/** neofetch's facts, from the same data as the home page. */
export function fetchFacts(up: string): [string, string][] {
  const study = PATH.find((p) => p.title.startsWith("BASc"));
  return [
    ["role", HERO.role],
    ["host", HERO.badge],
    ["shell", `agent-sh 2.0 · ${AGENTS} agents`],
    ["uptime", `${up} (this session)`],
    ["building", FLAGSHIPS.map((x) => x.title.split(" — ")[0]).join(" · ")],
    ["study", study ? `${study.title.replace("Applied Computer Science", "Applied CS")} · ${study.org.split(",")[0]}` : ""],
    ["languages", "NL FR EN DE JA ES"],
    ["site", "Next.js 16 · React 19 · static"],
  ];
}
