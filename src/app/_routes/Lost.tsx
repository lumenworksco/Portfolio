import Link from "next/link";
import { RouteStyles } from "./styles";
import { LostStyles } from "./lostStyles";
import { ELSEWHERE, SITE, type Match } from "./site";

export type RowState = { state: "checking" | "checked" | "best"; color?: string; score?: number };
export type LogLine = { id: number; who: string; color: string; text: string };

type Props = {
  /** The address that was asked for; null until known (it only is in the browser). */
  path?: string | null;
  best?: Match | null;
  rows?: Record<string, RowState>;
  log?: LogLine[];
  /** The big 404, while the agents scramble it into place. */
  glyphs?: string;
  phase?: "search" | "done";
  onBack?: (() => void) | null;
  /** The agents' cursors (live only). */
  agents?: React.ReactNode;
};

const GREEN = "#2be38a";

/** A Link for pages on this site, a plain link for the other sites. */
function Go({ external, ...props }: React.ComponentProps<"a"> & { href: string; external?: boolean }) {
  return external ? <a {...props} /> : <Link {...props} />;
}

/** What a visitor without JavaScript sees in the log. */
const STATIC_LOG: LogLine[] = [
  { id: 0, who: "qa", color: GREEN, text: "GET this address → 404" },
  { id: 1, who: "links", color: GREEN, text: `searched ${SITE.length} pages, 0 matches` },
  { id: 2, who: "writer", color: GREEN, text: "nothing to write. pick a page from the map" },
];

// The 404 itself. Pure markup: not-found.tsx renders it as is for the first paint and for
// visitors without JavaScript; LostLive renders it again with the agents' search in it.
export default function Lost({ path = null, best = null, rows = {}, log = STATIC_LOG, glyphs = "404", phase, onBack, agents }: Props) {
  const target = best ? best.route : null;
  const checked = Object.values(rows).filter((r) => r.state !== "checking").length;
  return (
    <main className="rt-shell lost" data-phase={phase}>
      <RouteStyles />
      <LostStyles />
      <div className="rt-grid" aria-hidden="true" />
      <div className="rt-grain" aria-hidden="true" />

      <div className="lost-wrap">
        <section className="lost-copy">
          <p className="rt-marker">
            {"// 404 · "}
            <span>not found</span>
          </p>
          <div className="lost-core" data-core aria-hidden="true">
            <span className="lost-radar" />
            <p className="lost-big">
              {glyphs}
              <i className="lost-caret" />
            </p>
          </div>
          <h1 className="rt-title">Nothing written here yet</h1>
          <p className="rt-text">
            {phase === "search" ? (
              <>
                The agents are searching the whole site for <code>{path}</code>.
              </>
            ) : (
              <>
                The agents searched the whole site for <code>{path ?? "this address"}</code> and could not find it.{" "}
                {target ? (
                  <>
                    The closest page is <strong>{target.label}</strong>.
                  </>
                ) : path ? (
                  <>Nothing comes close, so start from the home page or pick a page from the map.</>
                ) : (
                  <>Pick a page from the map, or start from the home page.</>
                )}
              </>
            )}
          </p>
          <div className="rt-links">
            <Go href={target ? target.href : "/"} external={target?.external} className="rt-btn rt-primary" data-cta>
              {target ? `Open ${target.label}` : "Go home"}
              <span className="rt-to">{target ? target.route : "/"}</span>
            </Go>
            {target && target.id !== "home" && (
              <Link href="/" className="rt-btn">
                Home
              </Link>
            )}
            {onBack && (
              <button type="button" className="rt-btn" onClick={onBack}>
                ← Back
              </button>
            )}
          </div>
          {target && (
            <p className="lost-hint" data-hint>
              {Math.round(best!.score * 100)}% match · press <kbd>↵</kbd> to open
            </p>
          )}
        </section>

        <section className="lost-term" aria-label="Site map">
          <div className="lost-bar">
            <span className="lost-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="lost-bar-title">agents · site map</span>
            <b>{phase ? `${checked}/${SITE.length}` : `${SITE.length} pages`}</b>
          </div>
          <ul className="lost-tree">
            {SITE.map((r, i) => {
              const row = rows[r.id];
              const state = row?.state;
              return (
                <li key={r.id}>
                  {i === 0 && <p className="lost-group">braunf.com</p>}
                  {i === ELSEWHERE && <p className="lost-group">elsewhere</p>}
                  <Go
                    href={r.href}
                    external={r.external}
                    className="lost-row"
                    data-row={r.id}
                    data-state={state}
                    style={row?.color ? ({ "--who": row.color } as React.CSSProperties) : undefined}
                  >
                    <span className="lost-branch" aria-hidden="true">
                      {r.branch}
                    </span>
                    <span className="lost-route">{r.route}</span>
                    <span className="lost-label">
                      {r.label}
                      {r.external && <span aria-label=" (another site)"> ↗</span>}
                    </span>
                    <span className="lost-status" aria-hidden="true">
                      {state === "checking" ? "scanning" : state === "checked" ? (row.score === undefined ? "no match" : `${Math.round(row.score * 100)}%`) : state === "best" ? `closest · ${Math.round(best!.score * 100)}%` : ""}
                    </span>
                    {state === "best" && <span className="lost-note">{r.note}</span>}
                  </Go>
                </li>
              );
            })}
          </ul>
          <ol className="lost-log" aria-hidden="true">
            {log.slice(-5).map((l) => (
              <li key={l.id}>
                <b style={{ color: l.color }}>[{l.who}]</b> {l.text}
              </li>
            ))}
          </ol>
        </section>
      </div>
      {agents}
    </main>
  );
}
