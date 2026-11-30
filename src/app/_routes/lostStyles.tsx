import { minify } from "./styles";

// The 404's own layout, on top of RouteStyles. Live-only effects (cursors, pings) live in LostLive, so they load with its chunk and not with every page's payload.
export function LostStyles() {
  return (
    <style href="braunf-lost" precedence="default">
      {CSS}
    </style>
  );
}

const CSS = minify(`
.lost { place-items: center; }

.lost-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1160px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 540px);
  gap: clamp(32px, 6vw, 80px);
  align-items: center;
}

.lost-copy {
  /* Room under the buttons for the agents to line up in. */
  padding-bottom: 34px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  min-width: 0;
}

.lost-core {
  position: relative;
  margin: -4px 0 -8px;
}

.lost-big {
  position: relative;
  margin: 0;
  font-size: clamp(112px, 15vw, 220px);
  font-weight: 700;
  line-height: 0.85;
  letter-spacing: -0.05em;
  color: var(--accent);
  text-shadow: 0 0 60px rgba(43, 227, 138, 0.3);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.lost-caret {
  display: inline-block;
  width: 0.09em;
  height: 0.72em;
  margin-left: 0.06em;
  vertical-align: 0;
  background: var(--accent);
  box-shadow: 0 0 24px rgba(43, 227, 138, 0.6);
  animation: rt-blink 1s steps(2, start) infinite;
}

.rt-text strong { color: #fff; }

.lost-hint {
  margin: -6px 0 0;
  font-family: var(--mono);
  font-size: 12px;
  color: var(--dim);
}

.lost-hint kbd {
  display: inline-block;
  min-width: 20px;
  padding: 0 5px;
  border: 1px solid var(--line-2);
  border-bottom-width: 2px;
  border-radius: 4px;
  font-family: var(--mono);
  text-align: center;
  color: var(--text);
}

.rt-shell button.rt-btn {
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}

/* ---------- the site map, as a terminal ---------- */

.lost-term {
  min-width: 0;
  border: 1px solid var(--line-2);
  border-radius: 12px;
  background: rgba(10, 13, 11, 0.86);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(43, 227, 138, 0.04);
  backdrop-filter: blur(8px);
  font-family: var(--mono);
  overflow: hidden;
}

.lost-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--line);
  font-size: 12px;
  color: var(--dim);
}

.lost-dots { display: flex; gap: 6px; }
.lost-dots i { width: 9px; height: 9px; border-radius: 50%; background: var(--line-2); }
.lost-bar-title { flex: 1; }
.lost-bar b { color: var(--accent); font-weight: 700; font-variant-numeric: tabular-nums; }

.lost-tree {
  margin: 0;
  padding: 8px 6px 10px;
  list-style: none;
  font-size: 13px;
}

.lost-group {
  margin: 8px 10px 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text);
}

.lost-tree li:first-child .lost-group { margin-top: 2px; }

.lost-row {
  position: relative;
  display: grid;
  grid-template-columns: 5.5ch 20ch minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 8px;
  min-height: 32px;
  padding: 0 10px;
  border-radius: 6px;
  color: var(--dim);
  text-decoration: none;
  transition: background-color 0.2s, color 0.2s, box-shadow 0.2s;
}

.lost-branch { color: var(--line-2); white-space: pre; }
.lost-route { color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lost-label { font-family: var(--display); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lost-status { font-size: 11px; text-align: right; white-space: nowrap; color: var(--dim); }

.lost-note {
  grid-column: 2 / -1;
  padding-bottom: 8px;
  margin-top: -4px;
  font-family: var(--display);
  font-size: 13px;
  color: var(--accent);
}

.lost-row:hover { background: rgba(255, 255, 255, 0.04); color: var(--text); }
.lost-row:hover .lost-label { color: #fff; }
.lost-row:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }

.lost-row[data-state="checking"] {
  background: color-mix(in srgb, var(--who, var(--accent)) 14%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--who, var(--accent)) 70%, transparent);
  color: var(--text);
}
.lost-row[data-state="checking"] .lost-status { color: var(--who, var(--accent)); }

.lost-row[data-state="checked"] .lost-route,
.lost-row[data-state="checked"] .lost-label { color: #6c6a73; }
.lost-row[data-state="checked"] .lost-status { color: #6c6a73; }
.lost-row[data-state="checked"]:hover .lost-route,
.lost-row[data-state="checked"]:hover .lost-label { color: var(--text); }

.lost-row[data-state="best"] {
  background: rgba(43, 227, 138, 0.1);
  box-shadow: inset 2px 0 0 var(--accent), inset 0 0 0 1px rgba(43, 227, 138, 0.35);
  color: var(--text);
}
.lost-row[data-state="best"] .lost-label { color: #fff; font-weight: 700; }
.lost-row[data-state="best"] .lost-status { color: var(--accent); font-weight: 700; }

.lost-log {
  margin: 0;
  padding: 12px 16px 14px;
  min-height: calc(5 * 1.7em + 26px);
  list-style: none;
  border-top: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.25);
  font-size: 12px;
  line-height: 1.7;
  color: var(--dim);
}

.lost-log li { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lost-log b { font-weight: 700; }

/* ---------- smaller screens ---------- */

@media (max-width: 960px) {
  .lost-wrap { grid-template-columns: minmax(0, 1fr); max-width: 600px; }
}

@media (max-width: 560px) {
  .lost-row { grid-template-columns: 5.5ch minmax(0, 1fr) auto; }
  .lost-route { display: none; }
  .lost-note { grid-column: 2 / -1; }
  .lost-log { font-size: 11px; }
}

@media (pointer: coarse) {
  .lost-row { min-height: 42px; }
}

@media (prefers-reduced-motion: reduce) {
  .lost-caret { animation: none; }
  .lost-row { transition: none; }
}
`);
