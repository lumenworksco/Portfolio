"use client";

import { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Check, BookOpen, Radio, Flame, Brain, Leaf, Github, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import RoomShell from "@/components/room/RoomShell";
import Giant from "@/components/room/Giant";
import { TypewriterText } from "@/components/room/Typewriter";
import { GitHubActivity } from "@/components/GitHubActivity";
import { HuggingFaceActivity } from "@/components/HuggingFaceActivity";
import {
  achievements,
  typeColors,
  type Achievement,
  POKEDEX_UPDATED_FALLBACK,
  type Category,
  type PokemonType,
} from "@/data/achievements";
import { useSeenAchievements } from "@/lib/useSeenAchievements";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { useMusicPref } from "@/lib/musicPref";
import { playHoverBlip, playConfirmChime, playPowerOn, playShutterClick } from "@/lib/uiSfx";
import ChiptuneMusic from "@/components/ui/ChiptuneMusic";
import PocketOperator from "@/components/ui/PocketOperator";
import PolaroidStack from "@/components/ui/PolaroidStack";

// ─── Which tab is open lives in the URL hash, so /pokedex#now is linkable ─────
type Tab = "dex" | "now";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const getHash = () => window.location.hash;
const getServerHash = () => "";

function setTabInUrl(tab: Tab) {
  const url = tab === "now" ? "#now" : window.location.pathname + window.location.search;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// ─── When the Pokédex data last changed ────────────────────────────────────────
const UPDATED_ISO = process.env.NEXT_PUBLIC_POKEDEX_UPDATED || POKEDEX_UPDATED_FALLBACK;
const UPDATED_LABEL = new Date(`${UPDATED_ISO}T12:00:00Z`)
  .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  .toUpperCase();

// The number on each entry is its rank, most impressive first. The id stays stable so the
// "seen" marks survive re-ordering.
const DEX_NUMBER = new Map(achievements.map((a, i) => [a.id, String(i + 1).padStart(3, "0")]));

// How often each type appears across the entries, most common first (for the readout bar).
const TYPE_SPREAD = (() => {
  const counts = new Map<PokemonType, number>();
  for (const a of achievements) for (const t of a.types) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
})();
const TYPE_TOTAL = TYPE_SPREAD.reduce((n, [, c]) => n + c, 0);
const pad2 = (n: number) => String(n).padStart(2, "0");

// ─── Filter categories ─────────────────────────────────────────────────────────
const CATEGORIES: { id: Category | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "founding", label: "Founding" },
  { id: "hackathon", label: "Hackathon" },
  { id: "award", label: "Award" },
  { id: "education", label: "Education" },
  { id: "cert", label: "Cert" },
  { id: "research", label: "Research" },
  { id: "role", label: "Role" },
];

// ─── What I'm focused on now ───────────────────────────────────────────────────
const FOCUS = [
  { label: "Personal Projects", desc: "Building my own apps and tools end to end.", type: "FIRE", icon: Flame },
  { label: "Cross-lingual NLP research", desc: "Probing how small LLMs reason across languages.", type: "PSYCHIC", icon: Brain },
  { label: "CalmCampus", desc: "Shipping features for the student wellness app.", type: "GRASS", icon: Leaf },
] as const;

const tint = (type: string) => typeColors[type as keyof typeof typeColors] ?? "#A8A878";
// Light type colours take dark lettering on their badge; the rest take white.
const LIGHT_TYPES = new Set(["ELECTRIC", "NORMAL", "GRASS"]);
const ink = (type: string) => (LIGHT_TYPES.has(type) ? "#1c1c1c" : "#fff");
const typeVars = (type: string) => ({ ["--t" as string]: tint(type), ["--ink" as string]: ink(type) });

// ─── Type badge: solid colour and pixel lettering, as on the old handheld ─────
function TypeChip({ type }: { type: string }) {
  return (
    <span className="dx-type" style={typeVars(type)}>
      {type}
    </span>
  );
}

// ─── Entry card ────────────────────────────────────────────────────────────────
function EntryCard({
  achievement,
  onOpen,
  index,
  seen,
  soundEnabled,
  animate: playIn,
}: {
  achievement: Achievement;
  onOpen: () => void;
  index: number;
  seen: boolean;
  soundEnabled: boolean;
  animate: boolean;
}) {
  const Icon = achievement.icon;
  const no = DEX_NUMBER.get(achievement.id);

  return (
    <motion.div
      // Entries register one after another, each settling in from a bright flash
      initial={playIn ? { opacity: 0, y: 10, filter: "brightness(2.2)" } : false}
      animate={{ opacity: 1, y: 0, filter: "brightness(1)" }}
      transition={{ duration: 0.4, delay: Math.min(index, 20) * 0.035, ease: "easeOut" }}
    >
      <button
        type="button"
        className="dx-card"
        data-id={achievement.id}
        data-no={no}
        data-seen={seen || undefined}
        data-intro={playIn || undefined}
        style={{ ["--t" as string]: tint(achievement.types[0]), ["--d" as string]: `${Math.min(index, 20) * 35}ms` }}
        onClick={() => {
          if (soundEnabled) playConfirmChime();
          onOpen();
        }}
        onMouseEnter={() => soundEnabled && playHoverBlip()}
      >
        <span className="rm-sel" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <span>entry/{no}</span>
        </span>
        <span className="dx-card-top">
          <span className="dx-no dx-px">No.{no}</span>
          {seen && (
            <span className="dx-seen" title="Seen">
              <Check size={10} strokeWidth={3} aria-hidden="true" />
              <span className="sr-only">Seen</span>
            </span>
          )}
        </span>
        <span className="dx-icon" aria-hidden="true">
          <Icon size={22} />
        </span>
        <span className="dx-name">{achievement.name}</span>
        <span className="dx-org">{achievement.org}</span>
        <span className="dx-types">
          {achievement.types.map((t) => (
            <TypeChip key={t} type={t} />
          ))}
        </span>
        {achievement.highlight && <span className="dx-hl">★ {achievement.highlight}</span>}
      </button>
    </motion.div>
  );
}

// ─── Entry detail ──────────────────────────────────────────────────────────────
// Browsable with ← and → through the entries currently listed. Focus moves into the
// dialog, Tab stays inside it, and closing hands focus back to the entry's card.
function EntryModal({
  achievement,
  list,
  onNavigate,
  onClose,
  reducedMotion,
}: {
  achievement: Achievement;
  list: Achievement[];
  onNavigate: (a: Achievement) => void;
  onClose: () => void;
  reducedMotion: boolean;
}) {
  const Icon = achievement.icon;
  const no = DEX_NUMBER.get(achievement.id);
  const dialogRef = useRef<HTMLDivElement>(null);
  const pos = list.findIndex((a) => a.id === achievement.id);
  const prev = pos > 0 ? list[pos - 1] : null;
  const next = pos >= 0 && pos < list.length - 1 ? list[pos + 1] : null;
  // Which entry to hand focus back to when the dialog closes.
  const lastId = useRef(achievement.id);
  useEffect(() => {
    lastId.current = achievement.id;
  }, [achievement.id]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>(".dx-close")?.focus();
    return () => {
      document.body.style.overflow = "";
      document.querySelector<HTMLElement>(`.dx-card[data-id="${lastId.current}"]`)?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && prev) onNavigate(prev);
      else if (e.key === "ArrowRight" && next) onNavigate(next);
      else if (e.key === "Tab" && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (!dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNavigate, prev, next]);

  return (
    <motion.div
      className="dx-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      {/* The entry opens on a retro handheld: the one place the page goes full colour. */}
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={achievement.name}
        className="dx-modal"
        style={typeVars(achievement.types[0])}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="rm-sel" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <span>entry/{no} · open</span>
        </span>

        <header className="dx-dev-bar">
          <span className="dx-dev-led" aria-hidden="true" />
          <span>Pokédex</span>
          <span className="dx-dev-no" aria-hidden="true">
            No.{no}
          </span>
          <button type="button" onClick={onClose} aria-label="Close" className="dx-close">
            <X size={14} />
          </button>
        </header>

        <div className="dx-screen">
          <motion.div
            key={achievement.id}
            initial={reducedMotion ? false : { opacity: 0, filter: "brightness(2)" }}
            animate={{ opacity: 1, filter: "brightness(1)" }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <div className="dx-sprite">
              <span className="dx-sprite-icon" aria-hidden="true">
                <Icon size={40} strokeWidth={2.25} />
              </span>
              <span className="dx-types">
                {achievement.types.map((t) => (
                  <TypeChip key={t} type={t} />
                ))}
              </span>
            </div>

            <div className="dx-paper">
              <h2>{achievement.name}</h2>
              <dl className="dx-facts">
                <div>
                  <dt>Org</dt>
                  <dd>{achievement.org}</dd>
                </div>
                <div>
                  <dt>When</dt>
                  <dd>{achievement.period}</dd>
                </div>
              </dl>
              {achievement.highlight && <p className="dx-modal-hl">★ {achievement.highlight}</p>}
              <p className="dx-modal-text">{achievement.detail}</p>
            </div>
          </motion.div>
        </div>

        <nav className="dx-lcd" aria-label="Browse entries">
          <span className="dx-lcd-cursor" aria-hidden="true">
            ▶
          </span>
          {list.length > 1 && pos >= 0 ? (
            <>
              <button type="button" onClick={() => prev && onNavigate(prev)} disabled={!prev} aria-label={prev ? `Previous: ${prev.name}` : "Previous"}>
                <ChevronLeft size={12} aria-hidden="true" />
                <span aria-hidden="true">Prev</span>
              </button>
              <span className="dx-modal-pos" aria-live="polite">
                {String(pos + 1).padStart(3, "0")}/{String(list.length).padStart(3, "0")}
              </span>
              <button type="button" onClick={() => next && onNavigate(next)} disabled={!next} aria-label={next ? `Next: ${next.name}` : "Next"}>
                <span aria-hidden="true">Next</span>
                <ChevronRight size={12} aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="dx-modal-pos">Entry registered</span>
          )}
        </nav>
      </motion.div>
    </motion.div>
  );
}

// ─── A live feed, framed as a terminal window ──────────────────────────────────
function LiveWindow({ title, source, icon, children }: { title: string; source: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="dx-win" aria-label={title}>
      <header className="dx-win-bar">
        <span className="dx-live" aria-hidden="true" />
        <span className="dx-win-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="dx-win-title">{title}</span>
        <span className="dx-win-src">{source}</span>
      </header>
      <div className="dx-win-body">{children}</div>
    </section>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function PokedexPage() {
  const hash = useSyncExternalStore(subscribeHash, getHash, getServerHash);
  const tab: Tab = hash === "#now" ? "now" : "dex";
  const reducedMotion = usePrefersReducedMotion();

  const [filter, setFilter] = useState<Category | "all">("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Achievement | null>(null);
  const router = useRouter();
  const [beatsLaunching, setBeatsLaunching] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [musicOn, toggleMusic] = useMusicPref();
  const { seenIds, markSeen, seenCount } = useSeenAchievements();

  const total = achievements.length;
  const seenPct = total ? Math.round((seenCount / total) * 100) : 0;

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: achievements.length };
    for (const a of achievements) counts[a.category] = (counts[a.category] ?? 0) + 1;
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return achievements.filter((a) => {
      const matchesCategory = filter === "all" || a.category === filter;
      const matchesQuery = q.length === 0 || a.name.toLowerCase().includes(q) || a.org.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [filter, query]);

  const handleSelect = useCallback(
    (a: Achievement) => {
      setSelected(a);
      markSeen(a.id);
    },
    [markSeen],
  );
  const handleClose = useCallback(() => setSelected(null), []);
  const handleNavigate = useCallback(
    (a: Achievement) => {
      if (musicOn) playHoverBlip();
      handleSelect(a);
    },
    [musicOn, handleSelect],
  );

  // The sampler on the left edge opens Beats; the polaroids open the photo portfolio.
  const openBeats = useCallback(() => {
    if (beatsLaunching) return;
    playPowerOn();
    setBeatsLaunching(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.push("/music"), reduced ? 0 : 650);
  }, [beatsLaunching, router]);
  const shutter = useCallback(() => {
    playShutterClick();
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 260);
  }, []);

  // Back/forward cache can restore this page mid-launch; clear the flash state.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setBeatsLaunching(false);
      setPhotoFlash(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // "/" jumps to the search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && tag !== "INPUT" && tag !== "TEXTAREA" && tab === "dex" && !selected) {
        e.preventDefault();
        document.getElementById("dx-search")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, selected]);

  return (
    <RoomShell room="pokedex" current="/pokedex/" tools={<ChiptuneMusic enabled={musicOn} onToggle={toggleMusic} />}>
      <PocketOperator onLaunch={openBeats} disabled={beatsLaunching} />
      <PolaroidStack href="https://braunf25.myportfolio.com" onLaunch={shutter} />
      <AnimatePresence>
        {beatsLaunching && (
          <motion.div
            key="beats-flash"
            aria-hidden="true"
            className="dx-flash"
            style={{ background: "#2be38a" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0] }}
            transition={{ duration: 0.65, times: [0, 0.25, 1], ease: "easeOut" }}
          />
        )}
        {photoFlash && (
          <motion.div
            key="photo-flash"
            aria-hidden="true"
            className="dx-flash"
            style={{ background: "#fff" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.6, 0] }}
            transition={{ duration: 0.26, times: [0, 0.2, 1], ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      <main className="rm-main">
        <p className="rm-marker">
          {"// "}ROOM_01 POKEDEX{" "}
          <span className="dx-marker-meta">
            <span>INDEX [{total} ENTRIES] · UPDATED </span>
            <time dateTime={UPDATED_ISO}>{UPDATED_LABEL}</time>
          </span>
        </p>
        <Giant fit={4.02} label="Pokédex: achievements and what Florian is working on now">
          POKéDEX
        </Giant>

        <p className="rm-log">
          <span className="rm-log-who">prof.braùn&gt;</span>
          <span>
            <TypewriterText
              key={tab}
              segments={
                tab === "dex"
                  ? [
                      { text: `${total} entries logged so far: every hackathon, award, role and course. ` },
                      { text: "Open one to read its entry.", style: { color: "var(--text)", fontWeight: 700 } },
                    ]
                  : [
                      { text: "This is what I am training right now, plus my latest moves, " },
                      { text: "pulled live from GitHub and Hugging Face.", style: { color: "var(--text)", fontWeight: 700 } },
                    ]
              }
              startDelay={250}
            />
            <span className="rm-caret" aria-hidden="true" />
            <span className="dx-next" aria-hidden="true">
              ▼
            </span>
          </span>
        </p>

        {/* The readout: what is in the dex, counted from the entries themselves */}
        <section className="dx-readout" aria-label="The Pokédex at a glance">
          <dl className="dx-stats">
            <div>
              <dt>Entries</dt>
              <dd>{pad2(total)}</dd>
            </div>
            <div>
              <dt>Hackathons</dt>
              <dd>{pad2(categoryCounts.hackathon ?? 0)}</dd>
            </div>
            <div>
              <dt>Research</dt>
              <dd>{pad2(categoryCounts.research ?? 0)}</dd>
            </div>
            <div>
              <dt>Certs</dt>
              <dd>{pad2(categoryCounts.cert ?? 0)}</dd>
            </div>
          </dl>
          <div className="dx-spread">
            <p className="dx-spread-label">
              {"// "}TYPES <span>{TYPE_SPREAD.length} KINDS ACROSS {total} ENTRIES</span>
            </p>
            <div className="dx-spread-bar" aria-hidden="true" style={{ ["--n" as string]: TYPE_TOTAL }}>
              {TYPE_SPREAD.flatMap(([t, n], ti) =>
                Array.from({ length: n }, (_, k) => (
                  <i key={`${t}-${k}`} style={{ ["--t" as string]: tint(t), ["--d" as string]: `${ti * 60 + k * 12}ms` }} />
                )),
              )}
            </div>
            <ul className="dx-spread-key">
              {TYPE_SPREAD.map(([t, n]) => (
                <li key={t} style={{ ["--t" as string]: tint(t) }}>
                  <i aria-hidden="true" />
                  {t} <b>{n}</b>
                </li>
              ))}
            </ul>
            <p className="sr-only">
              {TYPE_SPREAD.map(([t, n]) => `${t} ${Math.round((n / TYPE_TOTAL) * 100)}%`).join(", ")}
            </p>
          </div>
        </section>

        {/* The two tabs */}
        <div role="tablist" aria-label="Pokédex sections" className="dx-tabs">
          <button
            type="button"
            role="tab"
            id="tab-panel-dex"
            aria-selected={tab === "dex"}
            aria-controls="panel-dex"
            className="dx-tab"
            onClick={() => {
              if (musicOn) playConfirmChime();
              setTabInUrl("dex");
            }}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span className="dx-cursor" aria-hidden="true">
              ▶
            </span>
            <span className="dx-tab-label">Pokédex</span>
            <span className="dx-tab-meta">
              {seenCount}/{total} seen
            </span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-panel-now"
            aria-selected={tab === "now"}
            aria-controls="panel-now"
            className="dx-tab"
            onClick={() => {
              if (musicOn) playConfirmChime();
              setTabInUrl("now");
            }}
          >
            <Radio size={16} aria-hidden="true" />
            <span className="dx-cursor" aria-hidden="true">
              ▶
            </span>
            <span className="dx-tab-label">Now</span>
            <span className="dx-tab-meta dx-tab-live">
              <i aria-hidden="true" /> Live
            </span>
          </button>
        </div>

        {/* ───────────── POKEDEX tab ───────────── */}
        {tab === "dex" && (
          <div id="panel-dex" role="tabpanel" aria-labelledby="tab-panel-dex" className="dx-panel">
            <div className="dx-tools">
              <label className="dx-search">
                <Search size={15} aria-hidden="true" />
                <input
                  id="dx-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or organisation"
                  aria-label="Search the Pokédex"
                  autoComplete="off"
                />
                <kbd aria-hidden="true">/</kbd>
              </label>

              <div className="dx-meter">
                <span className="dx-meter-label">
                  Seen <b>{seenCount}</b>/{total} · {seenPct}%
                </span>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuenow={seenCount}
                  aria-label="Entries you have opened"
                  className="dx-cells"
                >
                  {achievements.map((a) => (
                    <i key={a.id} data-on={seenIds.has(a.id) || undefined} style={{ ["--t" as string]: tint(a.types[0]) }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="dx-filters" role="group" aria-label="Filter by kind">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  aria-pressed={filter === cat.id}
                >
                  <b className="dx-cursor" aria-hidden="true">
                    ▶
                  </b>
                  {cat.label} <span>{categoryCounts[cat.id] ?? 0}</span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="dx-empty">
                <p>
                  <span>prof.braùn&gt;</span> No entry found for &ldquo;{query}&rdquo;
                  {filter !== "all" ? ` in ${CATEGORIES.find((c) => c.id === filter)?.label}` : ""}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                    document.getElementById("dx-search")?.focus();
                  }}
                >
                  Clear search
                </button>
              </div>
            ) : (
              <motion.div
                key={filter}
                className="dx-grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
              >
                {filtered.map((a, i) => (
                  <EntryCard
                    key={a.id}
                    achievement={a}
                    index={i}
                    seen={seenIds.has(a.id)}
                    soundEnabled={musicOn}
                    animate={!reducedMotion}
                    onOpen={() => handleSelect(a)}
                  />
                ))}
              </motion.div>
            )}
          </div>
        )}

        {/* ───────────── NOW tab ───────────── */}
        {tab === "now" && (
          <div id="panel-now" role="tabpanel" aria-labelledby="tab-panel-now" className="dx-panel">
            <div className="dx-focus-grid">
              {FOCUS.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.article
                    key={f.label}
                    className="dx-focus"
                    style={{ ["--t" as string]: tint(f.type) }}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.08 + i * 0.08, ease: "easeOut" }}
                  >
                    <p className="dx-no dx-px">FOCUS {String(i + 1).padStart(2, "0")}</p>
                    <span className="dx-icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h2>{f.label}</h2>
                    <p>{f.desc}</p>
                    <span className="dx-types">
                      <TypeChip type={f.type} />
                    </span>
                  </motion.article>
                );
              })}
            </div>

            <LiveWindow title="Live from GitHub" source="github.com/ipwnds" icon={<Github size={13} />}>
              <GitHubActivity />
            </LiveWindow>

            <LiveWindow title="Live from Hugging Face" source="hf.co/iPwnds" icon={<span style={{ fontSize: "13px", lineHeight: 1 }}>🤗</span>}>
              <HuggingFaceActivity />
            </LiveWindow>

            <p className="dx-note">Activity is fetched live and kept for 15 minutes. Focus updates whenever it changes.</p>
          </div>
        )}

        {/* Friend credit: not one of my own entries, kept visually separate */}
        <a className="dx-credit" href="https://delphi.tools/" target="_blank" rel="noopener noreferrer">
          delphi.tools ↗ <span>built by a fellow developer</span>
        </a>
      </main>

      <AnimatePresence>
        {selected && (
          <EntryModal
            achievement={selected}
            list={filtered.some((a) => a.id === selected.id) ? filtered : achievements}
            onNavigate={handleNavigate}
            onClose={handleClose}
            reducedMotion={reducedMotion}
          />
        )}
      </AnimatePresence>
    </RoomShell>
  );
}
