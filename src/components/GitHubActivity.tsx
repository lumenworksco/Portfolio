"use client";

import { useEffect, useRef, useState } from "react";

const USERNAME = "ipwnds";
const CACHE_KEY = "dx-feed-github-v1";
export const FEED_TTL_MS = 15 * 60 * 1000;

interface Day {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface GitHubEvent {
  type: string;
  repo: { name: string };
  payload: { head?: string };
  created_at: string;
}

interface RecentPush {
  repo: string;
  message: string;
  createdAt: string;
}

interface Snapshot {
  days: Day[];
  total: number | null;
  pushes: RecentPush[];
  fetchedAt: number;
  /** The events API refused (usually its rate limit): keep this only briefly. */
  partial?: boolean;
}

const PARTIAL_TTL_MS = 2 * 60 * 1000;

// The public GitHub API allows 60 unauthenticated requests an hour per visitor, and
// one visit here costs up to six. Keep the last result for a while so reloads and
// tab switches do not spend them again.
export function readCache<T extends { fetchedAt: number }>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as T;
    return Date.now() - data.fetchedAt < FEED_TTL_MS ? data : null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, data: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Storage full or blocked: the feed still works, it just refetches next time.
  }
}

export function timeAgo(iso: string | number): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

function groupByWeek(days: Day[]): (Day | null)[][] {
  if (!days.length) return [];
  const startDay = new Date(days[0].date + "T00:00:00").getDay();
  const weeks: (Day | null)[][] = [];
  let week: (Day | null)[] = Array(startDay).fill(null);
  for (const d of days) {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}

// One label per month, at the first week that starts in it, skipping a label that
// would sit within three weeks of the previous one.
function monthLabels(weeks: (Day | null)[][]) {
  const labels: { label: string; index: number }[] = [];
  let lastMonth = -1;
  let lastIndex = -4;
  weeks.forEach((week, wi) => {
    const first = week.find((d) => d !== null);
    if (!first) return;
    const date = new Date(first.date + "T00:00:00");
    const m = date.getMonth();
    if (m !== lastMonth && wi - lastIndex >= 3) {
      labels.push({ label: date.toLocaleString("en-US", { month: "short" }), index: wi });
      lastMonth = m;
      lastIndex = wi;
    }
  });
  return labels;
}

async function load(): Promise<Snapshot> {
  const [contrib, evtsRaw] = await Promise.all([
    fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }),
    fetch(`https://api.github.com/users/${USERNAME}/events/public`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  // The latest push to each repository, five repositories at most.
  const events: GitHubEvent[] = Array.isArray(evtsRaw) ? evtsRaw : [];
  const seen = new Set<string>();
  const unique = events
    .filter((e) => e.type === "PushEvent" && e.payload.head)
    .filter((e) => {
      if (seen.has(e.repo.name)) return false;
      seen.add(e.repo.name);
      return true;
    })
    .slice(0, 5);

  // Push events no longer carry commit messages, so read each head commit.
  const pushes = await Promise.all(
    unique.map(async (e) => {
      try {
        const r = await fetch(`https://api.github.com/repos/${e.repo.name}/commits/${e.payload.head}`);
        if (!r.ok) return null;
        const data = await r.json();
        const msg: string = data?.commit?.message?.split("\n")[0] ?? "";
        return msg ? { repo: e.repo.name.split("/").pop() ?? e.repo.name, message: msg, createdAt: e.created_at } : null;
      } catch {
        return null;
      }
    }),
  );

  return {
    days: contrib.contributions ?? [],
    total: contrib.total?.lastYear ?? null,
    pushes: pushes.filter((p): p is RecentPush => p !== null),
    fetchedAt: Date.now(),
    partial: evtsRaw === null || pushes.some((p) => p === null),
  };
}

export function GitHubActivity() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const fresh = readCache<Snapshot>(CACHE_KEY);
    const cached = fresh && fresh.partial && Date.now() - fresh.fetchedAt > PARTIAL_TTL_MS ? null : fresh;
    const done = (s: Snapshot) => alive && setSnap(s);
    if (cached) {
      queueMicrotask(() => done(cached));
    } else {
      load()
        .then((s) => {
          writeCache(CACHE_KEY, s);
          done(s);
        })
        .catch(() => alive && setFailed(true));
    }
    return () => {
      alive = false;
    };
  }, []);

  // On narrow screens the calendar scrolls; start at the most recent weeks.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [snap]);

  if (failed) {
    return (
      <p className="gh-msg">
        GitHub did not answer just now.{" "}
        <a href={`https://github.com/${USERNAME}`} target="_blank" rel="noopener noreferrer">
          See the profile ↗
        </a>
      </p>
    );
  }

  if (!snap) {
    return (
      <div className="gh-skeleton" aria-busy="true" aria-label="Loading GitHub activity">
        <span />
        <div />
        <span />
        <span />
        <span />
      </div>
    );
  }

  const weeks = groupByWeek(snap.days);
  const labels = monthLabels(weeks);
  const cols = { ["--weeks" as string]: weeks.length };

  return (
    <div className="gh">
      <div className="gh-head">
        <a href={`https://github.com/${USERNAME}`} target="_blank" rel="noopener noreferrer">
          @{USERNAME}
        </a>
        {snap.total !== null && (
          <span>
            <b>{snap.total.toLocaleString("en-US")}</b> contributions in the last year
          </span>
        )}
      </div>

      <div className="gh-cal" ref={scroller}>
        <div className="gh-months" style={cols} aria-hidden="true">
          {labels.map((m) => (
            <span key={m.index} style={{ gridColumn: `${m.index + 1} / span 3` }}>
              {m.label}
            </span>
          ))}
        </div>
        <div
          className="gh-days"
          style={cols}
          role="img"
          aria-label={`Contribution calendar for the last year: ${snap.total ?? "unknown"} contributions`}
        >
          {weeks.flatMap((week, wi) =>
            week.map((day, di) =>
              day ? (
                <i
                  key={`${wi}-${di}`}
                  data-l={day.level}
                  title={`${day.date} · ${day.count} contribution${day.count !== 1 ? "s" : ""}`}
                />
              ) : (
                <i key={`${wi}-${di}`} data-empty="" />
              ),
            ),
          )}
        </div>
      </div>
      <div className="gh-legend" aria-hidden="true">
        less <i data-l="0" />
        <i data-l="1" />
        <i data-l="2" />
        <i data-l="3" />
        <i data-l="4" /> more
      </div>

      {snap.pushes.length > 0 && (
        <div className="gh-recent">
          <p className="gh-label">{"// "}RECENT PUSHES</p>
          <ul>
            {snap.pushes.map((push) => (
              <li key={push.repo + push.createdAt}>
                <span className="gh-repo">{push.repo}</span>
                <span className="gh-line">{push.message}</span>
                <time dateTime={push.createdAt}>{timeAgo(push.createdAt)}</time>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="gh-fetched">fetched {timeAgo(snap.fetchedAt)}</p>
    </div>
  );
}
