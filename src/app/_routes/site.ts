// Every place the 404's agents search, drawn as a tree, and the matcher that picks the
// closest one to the address that was asked for. Captions come from the pages themselves.
// /terminal/ is left out on purpose: it is hidden from crawlers and not linked anywhere.

export type Route = {
  id: string;
  href: string;
  /** As shown in the tree. */
  route: string;
  label: string;
  note: string;
  /** Tree drawing in front of the row. */
  branch: string;
  external?: boolean;
  /** Words someone might have typed in the address when they meant this page. */
  keys: string[];
};

export const SITE: Route[] = [
  { id: "home", href: "/", route: "/", label: "Home", note: "Who I am and what I build", branch: "├─", keys: ["home", "index", "start", "about", "me", "florian", "braun", "cv", "resume", "portfolio"] },
  { id: "builds", href: "/#builds", route: "#builds", label: "Builds", note: "Flagship builds", branch: "│ ├─", keys: ["builds", "build", "flagship", "flagships", "showcase", "calmcampus", "velox"] },
  { id: "path", href: "/#path", route: "#path", label: "Path", note: "Luxembourg → Leuven → Tsukuba", branch: "│ ├─", keys: ["path", "trajectory", "timeline", "journey", "experience", "career", "education", "tsukuba", "leuven"] },
  { id: "matrix", href: "/#matrix", route: "#matrix", label: "Matrix", note: "The systems matrix", branch: "│ ├─", keys: ["matrix", "systems", "skills", "stack"] },
  { id: "chapters", href: "/#chapters", route: "#chapters", label: "Chapters", note: "The orb's seven chapters", branch: "│ └─", keys: ["chapters", "chapter", "orb", "agent", "agents", "life", "story"] },
  { id: "pokedex", href: "/pokedex/", route: "/pokedex/", label: "Pokédex", note: "Every hackathon, award, role and course", branch: "├─", keys: ["pokedex", "dex", "pokemon", "achievements", "awards", "hackathons", "hackathon", "courses"] },
  { id: "now", href: "/pokedex/#now", route: "#now", label: "Now", note: "Live GitHub and Hugging Face activity", branch: "│ └─", keys: ["now", "activity", "github", "huggingface", "status", "updates"] },
  { id: "music", href: "/music/", route: "/music/", label: "Beats", note: "Loops made on a PO-33 K.O.!", branch: "├─", keys: ["music", "beats", "beat", "loops", "po33", "audio", "songs"] },
  { id: "contact", href: "/contact/", route: "/contact/", label: "Contact", note: "Say hello, plus every project link", branch: "└─", keys: ["contact", "mail", "email", "hello", "hire", "reach"] },
  { id: "projects", href: "https://projects.braunf.com", route: "projects.braunf.com", label: "Projects", note: "Apps, tools and AI systems", branch: "├─", external: true, keys: ["projects", "project", "apps", "tools", "work"] },
  { id: "research", href: "https://research.braunf.com", route: "research.braunf.com", label: "Research", note: "Papers and ESP32 hardware", branch: "└─", external: true, keys: ["research", "papers", "paper", "esp32", "hardware", "lab", "mabushi", "publications"] },
];

/** Where the tree's second group ("elsewhere") starts. */
export const ELSEWHERE = SITE.findIndex((r) => r.external);

export type Match = { route: Route; score: number };

const IGNORE = new Set(["html", "htm", "php", "aspx", "www", "page", "pages", "the"]);

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

function similarity(word: string, key: string): number {
  if (word === key) return 1;
  if (word.length >= 3 && key.length >= 3 && (key.startsWith(word) || word.startsWith(key))) return 0.9;
  return 1 - distance(word, key) / Math.max(word.length, key.length);
}

function words(path: string): string[] {
  return path
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !IGNORE.has(w));
}

/** Each page's best similarity to the path (0 to 1), or null if the path has no usable words. */
function similarities(path: string): Record<string, number> | null {
  const ws = words(path);
  if (!ws.length) return null;
  const out: Record<string, number> = {};
  for (const route of SITE) out[route.id] = Math.max(...route.keys.flatMap((k) => ws.map((w) => similarity(w, k))));
  return out;
}

/** The scores worth showing next to each page in the map: only the ones that are at least a little close. */
export function scores(path: string): Record<string, number> | null {
  const all = similarities(path);
  if (!all) return null;
  return Object.fromEntries(Object.entries(all).filter(([, s]) => s >= 0.5));
}

/** The page closest to a path that was not found, or null if nothing is close enough. */
export function closest(path: string): Match | null {
  const all = similarities(path);
  if (!all) return null;
  let best: Match | null = null;
  for (const route of SITE) if (!best || all[route.id] > best.score) best = { route, score: all[route.id] };
  return best && best.score >= 0.6 ? best : null;
}
