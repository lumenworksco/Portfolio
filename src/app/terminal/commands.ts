// The terminal's commands. It's a copy of Florian's own terminal: Ghostty with his
// 抹茶の夜 Matcha Night setup (theme, starship prompt, eza/bat aliases, Fuji welcome screen,
// `keys`, `matcha-bg`), with the site's agents running as background jobs.
//
// Every fact printed here is read from src/data/home.ts or src/data/agentKnowledge.ts, the same
// content the rest of the site shows, so the terminal can't drift. Jokes say nothing about Florian.

import { ABOUT, CONTACT, FLAGSHIPS, HERO, MATRIX, NOW, PATH } from "@/data/home";
import { TOPICS, STARTER_PROMPTS, EMAIL } from "@/data/agentKnowledge";
import { respond } from "@/lib/agentEngine";

// ─── Output model ──────────────────────────────────────────────────────────────
/** Matcha Night colours: fg, bright white, white, sumi grey, matcha, moegi, shu, yamabuki, sora, sakura, aotake. */
export type Tone = "fg" | "w" | "d" | "f" | "g" | "G" | "e" | "y" | "b" | "m" | "c";

/** A run of text. `run` makes it a clickable command, `href` a link, `pill` an agent's name tag. */
export interface Seg {
  t: string;
  tone?: Tone;
  bold?: boolean;
  ul?: boolean;
  run?: string;
  href?: string;
  pill?: string;
}
export type Line = Seg[];

export type Proverb = [string, string, string];

export type Row =
  | { id: number; kind: "line"; segs: Line; typed?: boolean; cut?: number; only?: "narrow" | "wide" }
  | { id: number; kind: "prompt"; text: string; time: string; err: boolean; dur?: string }
  | { id: number; kind: "fetch"; uptime: string; proverb: Proverb | null }
  | { id: number; kind: "bat"; file: string; lines: Line[] }
  | { id: number; kind: "box"; title: string; lines: Line[] };

/** Queue items: rows to write, a pause where an agent "thinks", or a page to go to. */
export type Item = Row | { kind: "pause"; ms: number } | { kind: "go"; href: string };

let uid = 0;
export const nextId = () => ++uid;

type SegIn = Seg | string;
const seg = (s: SegIn): Seg => (typeof s === "string" ? { t: s } : s);
const L = (...s: SegIn[]): Line => s.map(seg);

export const ln = (...s: SegIn[]): Row => ({ id: nextId(), kind: "line", segs: L(...s) });
export const typed = (...s: SegIn[]): Row => ({ id: nextId(), kind: "line", segs: L(...s), typed: true, cut: 0 });
export const gap = (): Row => ln("");
const bat = (file: string, lines: Line[]): Row => ({ id: nextId(), kind: "bat", file, lines });
const box = (title: string, lines: Line[]): Row => ({ id: nextId(), kind: "box", title, lines });

const tone =
  (tn: Tone) =>
  (t: string, bold = false): Seg => ({ t, tone: tn, bold });
export const w = tone("w");
export const d = tone("d");
export const f = tone("f");
export const g = tone("g");
export const G = tone("G");
export const e = tone("e");
export const y = tone("y");
export const b = tone("b");
export const m = tone("m");
export const c = tone("c");
export const run = (t: string, cmd = t, tn: Tone = "g"): Seg => ({ t, run: cmd, tone: tn });
export const link = (t: string, href: string): Seg => ({ t, href, tone: "c" });
/** Clicking a `copy` segment copies text (or, with `copy:/path`, that file's contents) instead of running it. */
export const COPY = "copy:";
export const copyText = (label: string, text: string): Seg => ({ t: label, run: `${COPY}${text}`, tone: "m" });

// ─── Agents ────────────────────────────────────────────────────────────────────
/** The site's agents, running as background jobs (starship shows them as ✦ 18). */
export const AGENTS = 18;
const AGENT_COLORS = ["#e2604a", "#eeb04e", "#c3e29a", "#5cc2a0", "#7fa8d8", "#e898b8"];
const agentTag = (n: number): Seg => ({ t: `agent·${String(n).padStart(2, "0")}`, pill: AGENT_COLORS[n % AGENT_COLORS.length] });
const hashAgent = (s: string) => (Array.from(s).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % AGENTS) + 1;

const pad = (s: string, n: number) => (s.length >= n ? s + " " : s + " ".repeat(n - s.length));
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");

// ─── eza --icons ─────────────────────────────────────────────
export const ICON = {
  // Octicons (MIT), via Nerd Fonts' codepoints
  dir: "\uf4d3",
  txt: "\uf4a5",
  md: "\uf48a",
  log: "\uf4ed",
  branch: "\uf418",
};
const iconFor = (name: string) => (name.endsWith(".md") ? ICON.md : name.endsWith(".log") ? ICON.log : ICON.txt);

// ─── ことわざ (his welcome screen's kotowaza.txt) ──────────────────────────────
export const KOTOWAZA: Proverb[] = [
  ["七転び八起き", "nana korobi ya oki", "Fall seven times, stand up eight."],
  ["猿も木から落ちる", "saru mo ki kara ochiru", "Even monkeys fall from trees."],
  ["継続は力なり", "keizoku wa chikara nari", "Persistence is power."],
  ["石の上にも三年", "ishi no ue ni mo san nen", "Three years on a rock (patience brings success)."],
  ["急がば回れ", "isogaba maware", "If in a hurry, take the long way round."],
  ["塵も積もれば山となる", "chiri mo tsumoreba yama to naru", "Even dust, piled up, becomes a mountain."],
  ["一期一会", "ichi-go ichi-e", "One time, one meeting: treasure every moment."],
  ["花より団子", "hana yori dango", "Dumplings over flowers (substance over style)."],
  ["知らぬが仏", "shiranu ga hotoke", "Not knowing is Buddha (ignorance is bliss)."],
  ["十人十色", "jūnin toiro", "Ten people, ten colors."],
  ["出る杭は打たれる", "deru kui wa utareru", "The nail that sticks out gets hammered down."],
  ["井の中の蛙大海を知らず", "i no naka no kawazu taikai wo shirazu", "A frog in a well knows nothing of the ocean."],
  ["案ずるより産むが易し", "anzuru yori umu ga yasushi", "Doing is easier than worrying."],
  ["初心忘るべからず", "shoshin wasuru bekarazu", "Never forget your beginner's mind."],
  ["雨降って地固まる", "ame futte ji katamaru", "After rain, the ground hardens."],
  ["千里の道も一歩から", "senri no michi mo ippo kara", "A journey of a thousand miles begins with one step."],
  ["覆水盆に返らず", "fukusui bon ni kaerazu", "Spilt water won't return to the tray."],
  ["能ある鷹は爪を隠す", "nō aru taka wa tsume wo kakusu", "The talented hawk hides its claws."],
  ["改善", "kaizen", "Continuous improvement, one small step every day."],
  ["侘び寂び", "wabi-sabi", "Beauty in imperfection and impermanence."],
];
export const randomProverb = (): Proverb => KOTOWAZA[Math.floor(Math.random() * KOTOWAZA.length)];

// ─── 和柄 background patterns (matcha-bg) ──────────────────────────────────────
export const PATTERNS = [
  "seigaiha", "asanoha", "same-komon", "kikko", "kagome", "sazanami",
  "shippo", "shippo-komon", "arare", "gyogi", "kakudoshi", "tatewaku",
];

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
  for (const it of MATRIX) {
    if (!it.href) continue;
    let k = slug(it.title.replace(/^\d+\s+/, "").replace(/^Project /, ""));
    if (k === "gonomichi") k = "go";
    if (!o[k] && !/datacamp/.test(k)) o[k] = { href: it.href, label: it.href.replace(/^https:\/\//, "") };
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
const resolveOpen = (a: string) =>
  OPENABLE[a] ? a : OPEN_ALIASES[a] && OPENABLE[OPEN_ALIASES[a]] ? OPEN_ALIASES[a] : null;

// ─── Files in ~ ────────────────────────────────────────────────────────────────
const live = PATH.filter((p) => p.live);

const FILES: Record<string, () => Line[]> = {
  "about.txt": () => [
    L(w("Florian Braùn", true), d(` · ${HERO.role}`)),
    L(),
    ...ABOUT.paragraphs.flatMap((p) => [p.map((r) => (r.b ? G(r.t) : seg(r.t))), L()]),
    ...ABOUT.principles.map((p) => L(g(pad(p.title, 16)), d(p.text))),
  ],
  "now.md": () => [
    L(m("# right now", true)),
    L(),
    ...NOW.flatMap((n) => [L(f(n.n + "  "), w(n.title, true), "  ", y(`[${n.tag.toLowerCase()}]`)), L("    ", d(n.text))]),
  ],
  "path.log": () => [
    ...PATH.map((p) => L(p.live ? G("● ") : p.next ? y("◌ ") : f("· "), b(pad(p.when, 16)), w(p.title, true), d(` — ${p.org}`))),
    L(),
    L(G("● "), f("now  "), y("◌ "), f("next  "), f("· past")),
  ],
  "skills.txt": () => {
    // The skills topic is the curated list the site's agents answer from.
    const t = TOPICS.find((x) => x.id === "skills")!.answer;
    return t.split(/(?<=\.)\s+(?=[A-Z])/).map((s) => {
      const mm = s.match(/^([^:]+):\s*(.*)$/);
      return mm ? L(g(pad(mm[1], 22)), mm[2].replace(/,\s*(plus\s*)?/g, " · ").replace(/\.$/, "")) : L(d(s));
    });
  },
  "languages.txt": () => {
    const t = TOPICS.find((x) => x.id === "languages")!.answer;
    return t
      .replace(/\.$/, "")
      .split(/,\s*|\s+and\s+(?=[A-Z][a-z]+ is )/)
      .map((part) => L(part.charAt(0).toUpperCase() + part.slice(1)));
  },
  "contact.txt": () => [
    L(g(pad("email", 12)), link(EMAIL, `mailto:${EMAIL}`)),
    ...CONTACT.links.map((l) =>
      L(g(pad(/github/.test(l.href) ? "github" : /linkedin/.test(l.href) ? "linkedin" : "huggingface", 12)), link(l.label, l.href)),
    ),
    L(g(pad("page", 12)), run("cd contact")),
    L(),
    L(d(CONTACT.text)),
  ],
};
const FILE_NAMES = Object.keys(FILES);
const resolveFile = (a: string) => {
  const k = a.replace(/^\.?\/?/, "").replace(/^~\//, "");
  return FILE_NAMES.find((n) => n === k || n.split(".")[0] === k) ?? null;
};
const fileSize = (n: string) => {
  const bytes = new TextEncoder().encode(FILES[n]().map((l) => l.map((s) => s.t).join("")).join("\n")).length;
  return bytes < 1000 ? `${bytes}` : `${(bytes / 1000).toFixed(1)}k`;
};

const GHOSTTY_ONE_LINER = [
  "curl -fsSL https://braunf.com/terminal/matcha-night.ghostty -o ~/.config/ghostty/matcha-night.ghostty",
  "echo 'config-file = matcha-night.ghostty' >> ~/.config/ghostty/config",
].join("\n");

const PROJECT_GROUPS = ["AI & data", "Products", "Hardware"] as const;
const projectList = () =>
  MATRIX.filter((x) => (PROJECT_GROUPS as readonly string[]).includes(x.cat) && !/DataCamp/.test(x.title));
const projectKey = (title: string) => resolveOpen(slug(title.replace(/^Project /, "")));

// ─── zsh-syntax-highlighting ───────────────────────────────────────────────────
export const COMMANDS = [
  "help", "whoami", "ls", "ll", "lt", "cat", "projects", "path", "ask", "agents", "btop",
  "cd", "z", "open", "exit", "fuji", "fastfetch", "keys", "matcha", "matcha-bg", "kotowaza",
  "history", "clear", "date", "echo", "pwd", "contact", "skills", "now", "about", "config",
];
const BUILTINS = new Set(["cd", "echo", "pwd", "history", "exit", "exec", "clear", "sudo"]);
const ALIASES = new Set(["ls", "ll", "la", "lt", "cat", "top", "lg", ".."]);
const FUNCTIONS = new Set(["fuji", "keys", "matcha", "matcha-bg", "y", "z", "kotowaza", "ask", "agents"]);
const KNOWN = new Set([
  ...COMMANDS, "bat", "neofetch", "vim", "nano", "rm", "ssh", "make", "ping", "lazygit", "yazi", "git", "man",
  "mail", "languages", "cv", "resume", "quit", "hi", "hello", "tree", "jobs", "ps", "htop", "reload",
]);

/** Colours the prompt as you type, with his ZSH_HIGHLIGHT_STYLES. */
export function highlight(input: string): Seg[] {
  const out: Seg[] = [];
  const re = /(\s+)|("[^"]*"?|'[^']*'?)|(#.*$)|(\S+)/g;
  let first = true;
  const question = looksLikeQuestion(input);
  const takesPath = /^\s*(cat|bat|ls|ll|lt|cd|z|less|more|head)\b/i.test(input);
  let mt: RegExpExecArray | null;
  while ((mt = re.exec(input))) {
    const [tok, space, quoted, comment, word] = mt;
    if (space) out.push({ t: tok });
    else if (comment) out.push({ t: tok, tone: "f" });
    else if (quoted) out.push({ t: tok, tone: "y" });
    else if (first) {
      first = false;
      const lw = word.toLowerCase();
      const tn: Tone = ALIASES.has(lw) || FUNCTIONS.has(lw) ? "c" : BUILTINS.has(lw) ? "G" : KNOWN.has(lw) ? "g" : question ? "fg" : "e";
      out.push({ t: word, tone: tn });
    } else if (/^-/.test(word)) out.push({ t: word, tone: "m" });
    else if (takesPath && (resolveFile(word) || PLACES[word.replace(/\/$/, "")] || /^projects\/?$/.test(word))) out.push({ t: word, ul: true });
    else out.push({ t: word });
  }
  return out;
}

// ─── Help and keys ─────────────────────────────────────────────────────────────
const HELP: [string, Tone, [string, string, string?][]][] = [
  ["get to know", "G", [
    ["whoami", "who's behind this"],
    ["ls", "what's in ~"],
    ["cat <file>", "read a file", "cat about"],
    ["projects", "what he builds"],
    ["path", "where he's been, where he's going"],
  ]],
  ["ask the agents", "m", [
    ["ask <question>", "18 agents answer from their notes", "ask what is he building?"],
    ["agents", "what the swarm is doing"],
  ]],
  ["move around", "b", [
    ["cd <page>", "go to a page on this site", "cd pokedex"],
    ["open <name>", "open a project or site in a new tab", "open research"],
    ["exit", "close the terminal  (or ` on an empty prompt)"],
  ]],
  ["this terminal", "y", [
    ["fuji", "the welcome screen"],
    ["keys", "keyboard shortcuts"],
    ["matcha", "whose terminal is this?"],
    ["config", "download or copy this setup"],
    ["matcha-bg <name>", "change the 和柄 background", "matcha-bg"],
    ["history", "what you've typed"],
    ["clear", "clear the screen  (⌘K)"],
  ]],
];

export const KEYS: [string, string][] = [
  ["⌘⇧P", "command palette"],
  ["⌘K", "clear the screen"],
  ["⌘⇧↑ / ⌘⇧↓", "jump between prompts"],
  ["` · ctrl+`", "close (his quick-terminal key)"],
  ["→", "accept the grey suggestion"],
  ["↑ / ↓", "history matching what you typed"],
  ["tab", "complete"],
  ["ctrl+c", "stop the agents"],
  ["select text", "copies it (copy-on-select)"],
];

// ─── Agent answers ─────────────────────────────────────────────────────────────
/** Topics whose shared text is out of date or misfiled; the terminal answers these itself. */
function ownAnswer(topicId: string | null): string | null {
  if (topicId === "about") {
    // The shared "about" topic holds the Mabushi Lab text, so answer from the home page's data.
    const now = live.map((p) => `${p.title} at ${p.org}`).join(", ");
    const [tsukuba, accenture] = PATH.filter((p) => p.next);
    return `Florian Braùn is an ${HERO.role.toLowerCase()} based in Leuven, Belgium, who grew up in Luxembourg. He's in the final stretch of a BASc in Applied Computer Science at UCLL. Right now: ${now}. Next: ${accenture.title} at ${accenture.org.split(",")[0]} from ${accenture.when.replace(" →", "")}, then ${tsukuba.text.charAt(0).toLowerCase()}${tsukuba.text.slice(1)}`;
  }
  if (topicId === "agent") {
    return "We're the agents that write braunf.com, running here as background jobs in Florian's own terminal. We answer from a curated set of notes about him, not a live language model, so if we have no notes on something we'll say so instead of guessing.";
  }
  if (topicId === "site") {
    return "braunf.com is a static Next.js 16 and React 19 site with Tailwind, Framer Motion and a little WebGL. This terminal is the easter egg behind the backtick key, dressed in Florian's own Ghostty setup.";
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
  if (links.length) out.push(ln(...links.flatMap((l, i): Seg[] => [f(i ? "   " : "→ "), link(l.label, internal(l.href))])));
  if (r.followUps.length) out.push(gap(), ...r.followUps.slice(0, 3).map((u) => ln(f("  › "), run(u.toLowerCase(), `ask ${u}`))));
  return out;
}

/** Input that reads like a question goes to the agents instead of "command not found". */
export const looksLikeQuestion = (s: string) =>
  /\?\s*$/.test(s) || /^(who|what|whats|what's|where|when|why|how|does|is|can|tell|show me|take me)\b/i.test(s.trim());

// ─── Fuzzy "did you mean" ──────────────────────────────────────────────────────
function lev(a: string, bb: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(bb.length).fill(0)]);
  for (let j = 1; j <= bb.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= bb.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === bb[j - 1] ? 0 : 1));
  return dp[a.length][bb.length];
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

// ─── Completion and suggestions ────────────────────────────────────────────────
export function candidates(input: string): string[] {
  const mt = input.match(/^(\s*)(\S*)(\s+)?(.*)$/)!;
  const [, , cmd, sp, rest] = mt;
  if (!sp) return COMMANDS.filter((x) => x.startsWith(cmd.toLowerCase()));
  const pool =
    cmd === "cat" || cmd === "bat" ? FILE_NAMES
    : cmd === "open" ? Object.keys(OPENABLE)
    : cmd === "cd" || cmd === "z" ? CD_NAMES
    : cmd === "matcha-bg" ? [...PATTERNS, "none", "fireflies"]
    : cmd === "ls" ? ["projects/"]
    : [];
  return pool.filter((x) => x.startsWith(rest.toLowerCase())).map((x) => `${cmd} ${x}`);
}
export function complete(input: string): { value: string; options: string[] } {
  const opts = candidates(input);
  if (opts.length === 0) return { value: input, options: [] };
  if (opts.length === 1) return { value: opts[0] + " ", options: [] };
  let pre = opts[0];
  for (const o of opts) while (!o.startsWith(pre)) pre = pre.slice(0, -1);
  return { value: pre.length > input.length ? pre : input, options: opts };
}
/** zsh-autosuggestions with ZSH_AUTOSUGGEST_STRATEGY=(history completion). */
export function suggest(input: string, history: string[]): string {
  if (!input.trim()) return "";
  const h = history.find((x) => x.startsWith(input) && x !== input);
  if (h) return h.slice(input.length);
  const opts = candidates(input);
  return opts.length === 1 && opts[0].length > input.length ? opts[0].slice(input.length) : "";
}

// ─── Runner ────────────────────────────────────────────────────────────────────
export interface Ctx {
  history: string[];
  started: number;
  /** When the page was deployed, for eza's relative times. */
  modified: number;
  bg: string;
  fireflies: boolean;
  /** A phone-sized window: wide tables drop a column. */
  narrow?: boolean;
}
export type Effect = {
  clear?: true;
  exit?: true;
  open?: string;
  go?: string;
  bg?: string;
  fireflies?: boolean;
  reboot?: true;
};
export interface Result {
  items: Item[];
  fx?: Effect;
  ok: boolean;
}

export function uptime(started: number) {
  const s = Math.max(1, Math.round((Date.now() - started) / 1000));
  if (s < 60) return `${s} sec${s === 1 ? "" : "s"}`;
  const mins = Math.floor(s / 60);
  return `${mins} min${mins === 1 ? "" : "s"}`;
}
const relTime = (t: number) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  const n = (v: number, unit: string) => `${v} ${unit}${v === 1 ? "" : "s"} ago`;
  if (s < 3600) return n(Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return n(Math.round(s / 3600), "hour");
  const dd = Math.round(s / 86400);
  return dd === 1 ? "yesterday" : `${dd} days ago`;
};

const okr = (items: Item[], fx?: Effect): Result => ({ items, fx, ok: true });
const fail = (items: Item[], fx?: Effect): Result => ({ items, fx, ok: false });

export function exec(raw: string, ctx: Ctx): Result {
  const line = raw.trim();
  const [head, ...restParts] = line.split(/\s+/);
  const cmd = (head ?? "").toLowerCase();
  const argRaw = restParts.join(" ");
  const arg = argRaw.toLowerCase();

  switch (cmd) {
    case "":
      return okr([]);

    case "help":
    case "man":
    case "?":
      return okr([
        ...HELP.flatMap(([title, tn, rows]) => [
          ln({ t: title, tone: tn, bold: true }),
          ...rows.map(([cm, desc, example]) =>
            ln("  ", run(cm, example ?? cm.split(" ")[0], "y"), " ".repeat(Math.max(1, 19 - cm.length)), d(desc)),
          ),
          gap(),
        ]),
        ln(f("or just type a question. "), run("keys", "keys", "y"), f(" lists the shortcuts.")),
      ]);

    case "whoami":
      return okr([
        ln(w("Florian Braùn", true), d(` — ${HERO.role.toLowerCase()}`)),
        ...live.map((p) => ln(G("● "), w(p.title), d(` · ${p.org}`))),
        ...PATH.filter((p) => p.next)
          .reverse()
          .map((p) => ln(y("◌ "), d(`${p.title} · ${p.org} · from ${p.when.replace(" →", "")}`))),
        ...PATH.filter((p) => p.title.startsWith("BASc")).map((p) => ln(f("· "), d(`${p.title} · ${p.org} · ${p.when}`))),
        gap(),
        ln(f("more: "), run("cat about"), f("  "), run("path"), f("  "), run("projects")),
      ]);

    // ls is `eza --icons --group-directories-first` in his shell
    case "ls":
    case "dir": {
      if (/projects/.test(arg)) return exec("projects", ctx);
      if (/(^|\s)-\w*l/.test(arg)) return exec("ll", ctx);
      if (/(^|\s)-\w*t|--tree/.test(arg)) return exec("lt", ctx);
      const entries: Seg[] = [
        { t: `${ICON.dir} projects`, run: "projects", tone: "b", bold: true },
        ...FILE_NAMES.map((n): Seg => ({ t: `${iconFor(n)} ${n}`, run: `cat ${n}`, tone: "fg" })),
      ];
      return okr([ln(...entries.flatMap((en, i): SegIn[] => (i ? ["  ", en] : [en])))]);
    }
    // ll/la: eza -l --icons --git --time-style=relative
    case "ll":
    case "la": {
      const perm = (p: string): Seg[] =>
        Array.from(p).map((ch) =>
          ch === "d" ? b(ch, true) : ch === "r" ? y(ch, true) : ch === "w" ? e(ch, true) : ch === "x" ? G(ch, true) : f(ch),
        );
      const when = relTime(ctx.modified);
      return okr([
        ln(...perm("drwxr-xr-x"), "     ", f("-"), " ", y("florian", true), " ", b(pad(when, 14)), f("-- "), { t: `${ICON.dir} projects`, run: "projects", tone: "b", bold: true }),
        ...FILE_NAMES.map((n) =>
          ln(...perm(".r--r--r--"), " ", G(fileSize(n).padStart(5)), " ", y("florian", true), " ", b(pad(when, 14)), f("-- "), { t: `${iconFor(n)} ${n}`, run: `cat ${n}` }),
        ),
      ]);
    }
    // lt: eza --tree --level=2 --icons
    case "lt":
    case "tree": {
      const ps = projectList();
      return okr([
        ln(b(`${ICON.dir} .`, true)),
        ...FILE_NAMES.map((n) => ln(f("├── "), run(`${iconFor(n)} ${n}`, `cat ${n}`, "fg"))),
        ln(f("└── "), { t: `${ICON.dir} projects`, run: "projects", tone: "b", bold: true }),
        ...ps.map((p, i) => {
          const k = projectKey(p.title);
          const label = `${ICON.dir} ${p.title.toLowerCase().replace(/^project /, "").replace(/\s+/g, "-")}`;
          return ln(f(i === ps.length - 1 ? "    └── " : "    ├── "), k ? run(label, `open ${k}`, "b") : b(label));
        }),
      ]);
    }

    // cat is `bat --paging=never` in his shell
    case "cat":
    case "bat":
    case "less":
    case "more":
    case "head": {
      if (!arg) return fail([ln(e("[bat error]"), d(": missing file")), ln(f("files: "), ...FILE_NAMES.flatMap((n) => [run(n, `cat ${n}`), f("  ")]))]);
      const k = resolveFile(arg);
      if (k) return okr([bat(k, FILES[k]())]);
      if (/projects/.test(arg)) return fail([ln(e("[bat error]"), d(`: '${argRaw}' is a directory.`)), ln(f("try "), run("ls projects/"))]);
      return fail([ln(e("[bat error]"), d(`: '${argRaw}': No such file or directory (os error 2)`)), ln(f("try "), run("ls"))]);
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
      const items: Item[] = [];
      for (const gname of PROJECT_GROUPS) {
        items.push(ln(m(`# ${gname.toLowerCase()}`, true)));
        for (const it of projectList().filter((x) => x.cat === gname)) {
          const k = projectKey(it.title);
          items.push(ln("  ", k ? run(it.title, `open ${k}`, "b") : b(it.title), " ".repeat(Math.max(1, 18 - it.title.length)), d(it.text)));
        }
        items.push(gap());
      }
      const v = FLAGSHIPS[0];
      items.push(ln(f("flagship: "), w(v.title.split(" — ")[0], true), f(" · "), d(v.stats.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(" · "))));
      items.push(ln(f("all of them: "), run("open projects")));
      return okr(items);
    }

    case "ask":
    case "agent":
    case "claude":
      return okr(ask(argRaw));

    // top is aliased to btop in his shell
    case "agents":
    case "jobs":
    case "ps":
    case "top":
    case "btop":
    case "htop": {
      const jobs: [number, string, string, number][] = [
        [1, "writing", "pokédex · now", 72],
        [4, "drawing", "card · CalmCampus", 54],
        [7, "typing", "path · Tsukuba, Oct 2027", 61],
        [9, "exploring", "beats · music", 23],
        [12, "reviewing", "contrast · footer", 38],
        [15, "idle", "waiting for you to scroll", 2],
        [18, "listening", "this terminal", 91],
      ];
      // On a phone the bar halves and the state column goes, so the task still fits beside it.
      const cells = ctx.narrow ? 5 : 10;
      const bar = (p: number): Seg[] => {
        const n = Math.max(0, Math.min(cells, Math.round((p / 100) * cells)));
        const k = (x: number) => Math.round((x / 10) * cells);
        return [G("■".repeat(Math.min(n, k(5)))), y("■".repeat(Math.max(0, Math.min(n, k(8)) - k(5)))), e("■".repeat(Math.max(0, n - k(8)))), f("■".repeat(cells - n))];
      };
      return okr([
        box("agents", [
          L(f(ctx.narrow ? pad("job", 10) + pad("load", 12) + "task" : pad("job", 10) + pad("state", 11) + pad("load", 16) + "task")),
          ...jobs.map(([n, st, task, p]) =>
            ctx.narrow
              ? L(agentTag(n), "  ", ...bar(p), f(` ${String(p).padStart(3)}%  `), d(task))
              : L(agentTag(n), "  ", st === "listening" ? G(pad(st, 11)) : pad(st, 11), ...bar(p), f(` ${String(p).padStart(3)}%  `), d(task)),
          ),
          L(f(`…and ${AGENTS - jobs.length} more, all in the background`)),
        ]),
        ln(m("✦ ", true), d(`${AGENTS} jobs · `), f("ask them anything: "), run("ask", "ask")),
      ]);
    }

    case "cd":
    case "z": {
      if (!arg) return okr([ln(f("→ "), d("home"))], { go: "/" });
      const key = arg.replace(/^\/+|\/+$/g, "") || "/";
      if (key === "terminal") return okr([ln(d("you're already here."))]);
      const zKey = cmd === "z" ? Object.keys(PLACES).find((k) => k.startsWith(key)) : undefined;
      const place = PLACES[key] ?? (zKey ? PLACES[zKey] : undefined);
      if (place) return okr([ln(f("→ "), d(place.label))], { go: place.href });
      const ext = resolveOpen(slug(key));
      if (ext) return okr([ln(d(`${key} lives on its own site. `), run(`open ${ext}`))]);
      return fail([ln(e(`cd: no such file or directory: ${argRaw}`)), ln(f("pages: "), ...CD_NAMES.flatMap((n) => [run(n, `cd ${n}`, "b"), f("  ")]))]);
    }

    case "open":
    case "xdg-open":
    case "start": {
      const k = resolveOpen(slug(arg));
      if (!k) {
        const keys = Object.keys(OPENABLE);
        return fail([ln(e(arg ? `open: nothing called '${argRaw}'` : "open: what should I open?")), ln(f("try: "), ...keys.flatMap((n) => [run(n, `open ${n}`), f(" ")]))]);
      }
      const o = OPENABLE[k];
      return okr([ln(f("→ opening "), link(o.label, o.href))], { open: o.href });
    }

    // His welcome screen: fastfetch with the Fuji logo, then a proverb
    case "fuji":
    case "fastfetch":
    case "neofetch":
    case "screenfetch":
      return okr([{ id: nextId(), kind: "fetch", uptime: uptime(ctx.started), proverb: randomProverb() }]);

    case "kotowaza":
    case "proverb": {
      const [jp, ro, en] = randomProverb();
      return okr([ln("  ", e("◉"), "  ", G(jp, true), "  ", f(ro)), ln("      ", d(en))]);
    }

    case "keys":
      return okr([ln(G("抹茶 Matcha Night — keys", true)), ...KEYS.map(([k, v]) => ln("  ", y(pad(k, 14)), d(v)))]);

    case "matcha":
      return okr([
        ln(G("抹茶の夜 Matcha Night", true), d(" — Florian's own terminal setup, in your browser.")),
        gap(),
        ln(g(pad("terminal", 11)), "Ghostty, at 90% opacity with a 24px blur"),
        ln(g(pad("theme", 11)), "Matcha Night, built from traditional Japanese colours (和色)"),
        ln("           ", e("朱 shu  "), y("山吹 yamabuki  "), G("萌黄 moegi  "), c("青竹 aotake  "), b("勿忘草 sora  "), m("桜 sakura")),
        ln(g(pad("font", 11)), "Moralerspace Neon: Monaspace + IBM Plex Sans JP"),
        ln(g(pad("background", 11)), "青海波 seigaiha, a faint wave pattern  ", run("matcha-bg", "matcha-bg", "y")),
        ln(g(pad("cursor", 11)), "a green comet trail and glow (his own shader)"),
        ln(g(pad("prompt", 11)), "starship on two lines, with the time as 時"),
        ln(g(pad("shell", 11)), "zsh with autosuggestions and syntax highlighting, eza, bat"),
        ln(g(pad("welcome", 11)), "Mt. Fuji over the waves, and a proverb  ", run("fuji", "fuji", "y")),
      ]);

    case "config":
    case "dotfiles":
    case "get-config":
      return okr([
        ln(G("抹茶の夜 Matcha Night", true), d(" — take Florian's setup home (MIT licence)")),
        gap(),
        ln("  ", link("matcha-night.zip", "/terminal/matcha-night.zip"), d("        everything: Ghostty, theme, shaders, 和柄, starship, zsh, installer")),
        ln("  ", link("matcha-night.ghostty", "/terminal/matcha-night.ghostty"), "  ", copyText("[copy]", "/terminal/matcha-night.ghostty"), d("  just Ghostty, theme built in, one file")),
        ln("  ", link("Matcha Night theme", "/terminal/matcha-night-theme.txt"), "    ", copyText("[copy]", "/terminal/matcha-night-theme.txt"), d("  just the colours")),
        gap(),
        ln(f("only Ghostty, in your terminal  "), copyText("[copy both lines]", `text:${GHOSTTY_ONE_LINER}`)),
        ...GHOSTTY_ONE_LINER.split("\n").map((l) => ln("  ", y(l))),
        ln(f("font: "), y("brew install --cask font-moralerspace"), f("   everything: unzip, then "), y("./install.sh")),
      ]);

    case "matcha-bg": {
      if (!arg) {
        return okr([
          ln(d("background: "), G(ctx.bg), d("   fireflies: "), G(ctx.fireflies ? "on" : "off")),
          ln("  ", d("和柄 patterns: "), ...PATTERNS.flatMap((p, i) => [...(i ? [f(", ")] : []), run(p, `matcha-bg ${p}`, "y")])),
          ln("  ", d("usage: "), y("matcha-bg <name>"), d(" | "), run("matcha-bg none", "matcha-bg none", "y"), d(" | "), run("matcha-bg fireflies on", "matcha-bg fireflies on", "y"), d("|"), run("off", "matcha-bg fireflies off", "y")),
        ]);
      }
      if (arg.startsWith("fireflies")) {
        const on = /\bon$/.test(arg) ? true : /\boff$/.test(arg) ? false : null;
        if (on === null) return fail([ln("usage: matcha-bg fireflies on|off")]);
        return okr([ln(G("抹茶"), ` background: ${ctx.bg}, fireflies: ${on ? "on" : "off"}`)], { fireflies: on });
      }
      if (arg === "none" || PATTERNS.includes(arg)) {
        return okr([ln(G("抹茶"), ` background: ${arg}, fireflies: ${ctx.fireflies ? "on" : "off"}`)], { bg: arg });
      }
      return fail([ln(`unknown background '${argRaw}'. Options: ${PATTERNS.join(", ")}, none`)]);
    }

    case "exec":
    case "reload":
      if (!arg || arg === "zsh") return okr([], { reboot: true });
      return fail([ln(`zsh: command not found: ${restParts[0]}`)]);

    case "history":
      return okr(
        ctx.history.length
          ? ctx.history
              .slice()
              .reverse()
              .map((h, i) => ln(f(String(i + 1).padStart(5) + "  "), run(h, h, "fg")))
          : [ln(d("nothing yet."))],
      );

    case "clear":
    case "cls":
      return okr([], { clear: true });

    case "exit":
    case "quit":
    case "logout":
    case ":q":
    case ":wq":
    case ":q!":
    case "exit()":
      return okr([ln(d("bye. the agents will keep your seat warm."))], { exit: true });

    case "date": {
      const fmt = (tz: string) =>
        new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date());
      return okr([ln(g(pad("Leuven", 9)), fmt("Europe/Brussels")), ln(g("つくば"), "   ", fmt("Asia/Tokyo"))]);
    }

    case "pwd":
      return okr([ln("/Users/florian")]);

    case "echo":
      return okr([ln(argRaw)]);

    case "hi":
    case "hello":
    case "hey":
    case "hallo":
    case "bonjour":
    case "konnichiwa":
    case "こんにちは":
      return okr([ln(agentTag(4), "  ", w("hi! "), d("type "), run("help"), d(" or just ask a question."))]);

    // ── his other tools, and jokes ─────────────────────────────────────────────
    case "lg":
    case "lazygit":
      return fail([ln(e("lazygit"), d(": needs a real tty. the code is on "), run("github", "open github"))]);
    case "y":
    case "yazi":
      return okr([ln(d("yazi needs a real tty. here's the folder instead:")), ...exec("lt", ctx).items]);
    case "sudo":
      if (/rm/.test(arg)) return exec(argRaw, ctx);
      if (/make me a sandwich/.test(arg)) return okr([ln(d("okay."))]);
      return fail([ln(e("florian is not in the sudoers file. this incident will be reported to the agents."))]);
    case "rm":
      if (/-rf|-fr|--no-preserve-root/.test(arg)) return okr([ln(agentTag(9), "  ", d("caught that. the filesystem is read-only, and so is our sense of humour."))]);
      return fail([ln(e(`rm: ${argRaw || "?"}: Read-only file system`))]);
    case "vim":
    case "vi":
    case "nvim":
    case "nano":
    case "emacs":
    case "code":
      return okr([ln(d(`${cmd}: the agents do all the editing here.`)), ln(f("(and no, you don't need to know how to quit.)"))]);
    case "git":
      if (arg === "blame") return okr([ln(d("every line: florian. a few: the agents."))]);
      if (arg.startsWith("push")) return fail([ln(e("remote: rejected. never push to main."))]);
      if (arg === "status") return okr([ln(d("On branch "), m(`${ICON.branch} life/main`)), ln(d("nothing to commit, working tree clean"))]);
      return okr([ln(d("git: try "), run("git blame"), d(" or "), run("open github"))]);
    case "make":
      return fail([ln(e(arg === "coffee" ? "make: *** No rule to make target 'coffee'. Stop." : "make: *** No targets specified. Stop."))]);
    case "ssh":
      if (arg.includes("velox")) {
        return fail([
          ln(d("connecting to velox…")),
          { kind: "pause", ms: 500 },
          ln(y("warning: live strategies running.")),
          ln(e("connection closed for your own protection.")),
        ]);
      }
      return fail([ln(e(`ssh: connect to host ${argRaw || "?"} port 22: Connection refused`))]);
    case "ping":
      return okr([ln(d("pong."))]);

    default: {
      if (looksLikeQuestion(line)) return okr(ask(line));
      const near = closest(cmd, COMMANDS);
      return fail([
        ln(`zsh: command not found: ${head}`),
        near ? ln(f("did you mean "), run(near), f("?  or "), run("help")) : ln(f("type "), run("help"), f(", or ask the agents a question.")),
      ]);
    }
  }
}

/** What a new window prints: his welcome screen, then the agents. */
const agentsLine = () => ln("  ", m("✦", true), "  ", d(`${AGENTS} agents are running in the background.`));
const hintNarrow = () => ln("     ", d("tap a suggestion below, type "), run("help"), d(", or ask a question."));
const hintWide = () => ln("     ", d("type "), run("help"), d(", or just ask a question. "), f("⌘⇧P for everything else."));

export function bootItems(narrow: boolean, started: number): Item[] {
  return [
    { id: nextId(), kind: "fetch", uptime: uptime(started), proverb: randomProverb() },
    agentsLine(),
    narrow ? hintNarrow() : hintWide(),
  ];
}

/**
 * The first boot screen, already in the page's HTML so phones see it before any script runs.
 * Both hints are there and CSS shows the one that fits; the proverb is picked once the page is live.
 */
export const FIRST_BOOT: Row[] = [
  { id: -1, kind: "fetch", uptime: "1 sec", proverb: null },
  { ...agentsLine(), id: -2 },
  { ...hintNarrow(), id: -3, only: "narrow" } as Row,
  { ...hintWide(), id: -4, only: "wide" } as Row,
];

/** fastfetch's modules with his Japanese keys, filled with the same data as the home page. */
export function fetchFacts(up: string): [string, string][] {
  const study = PATH.find((p) => p.title.startsWith("BASc"));
  return [
    ["系統 os", "Matcha Night · braunf.com"],
    ["機体 host", HERO.badge],
    ["役割 role", HERO.role],
    ["学業 study", study ? `${study.title.replace("Applied Computer Science", "Applied CS")} · ${study.org.split(",")[0]}` : ""],
    ["製作 builds", FLAGSHIPS.map((x) => x.title.split(" — ")[0]).join(" · ")],
    ["言語 langs", "NL FR EN DE JA ES"],
    ["稼働 up", up],
    ["命令 shell", `zsh · starship · ${AGENTS} agents`],
  ];
}
