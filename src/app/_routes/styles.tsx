// Styles for the 404 and the "has moved" pages: the home page's near-black, grid and grain,
// signal green. They are a hoisted <style> (React 19) rather than a CSS import, because
// not-found.tsx sits in the root layout's tree and an imported stylesheet would be loaded,
// render-blocking, by every page on the site. Next still carries the 404 in every page's
// RSC payload (as inert data), so the text is minified to keep that small.
export function RouteStyles() {
  return (
    <style href="braunf-routes" precedence="default">
      {MIN}
    </style>
  );
}

const CSS = `
.rt-shell {
  --bg: #070908;
  --line: #1d231f;
  --line-2: #29312c;
  --accent: #2be38a;
  --accent-ink: #03150b;
  --text: #f3f1ee;
  --dim: #a3a1a8;
  --display: var(--font-display), "Helvetica Neue", Arial, sans-serif;
  --mono: var(--font-mono), ui-monospace, Menlo, monospace;

  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 48px 22px;
  overflow: hidden;
  background:
    radial-gradient(700px 480px at 50% 38%, rgba(43, 227, 138, 0.11), transparent 70%),
    var(--bg);
  color: var(--text);
  font-family: var(--display);
  font-size: 16px;
  line-height: 1.6;
}

.rt-shell ::selection {
  background: var(--accent);
  color: var(--accent-ink);
}

.rt-grid,
.rt-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.rt-grid {
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 88px 88px;
  background-position: center;
  mask-image: radial-gradient(closest-side at 50% 45%, #000 30%, transparent 100%);
}

.rt-grain {
  opacity: 0.06;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.rt-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 560px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.rt-marker {
  margin: 0;
  font-family: var(--mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.rt-marker span {
  color: var(--accent);
}

.rt-big {
  margin: -6px 0 -10px;
  font-size: clamp(104px, 26vw, 196px);
  font-weight: 700;
  line-height: 0.85;
  letter-spacing: -0.05em;
  color: var(--accent);
  text-shadow: 0 0 60px rgba(43, 227, 138, 0.3);
}

.rt-title {
  margin: 0;
  font-size: clamp(28px, 6vw, 40px);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: #fff;
}

.rt-text {
  margin: 0;
  max-width: 460px;
  color: var(--dim);
}

.rt-text code {
  font-family: var(--mono);
  font-size: 0.9em;
  color: var(--text);
  overflow-wrap: anywhere;
}

/* The agents' search, written out as a log. */
.rt-log {
  width: 100%;
  margin: 4px 0 0;
  padding: 14px 16px;
  list-style: none;
  border: 1px solid var(--line-2);
  border-radius: 10px;
  background: rgba(13, 16, 14, 0.82);
  font-family: var(--mono);
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--dim);
}

.rt-log li {
  display: flex;
  gap: 14px;
  animation: rt-write 0.32s steps(14, end) both;
}

.rt-log li:nth-child(2) { animation-delay: 0.25s; }
.rt-log li:nth-child(3) { animation-delay: 0.5s; }
.rt-log li:nth-child(4) { animation-delay: 0.75s; }

.rt-log b {
  flex: none;
  width: 56px;
  font-weight: 700;
  color: var(--accent);
}

.rt-log li > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.rt-log em {
  font-style: normal;
  color: var(--text);
}

.rt-cursor {
  display: inline-block;
  width: 0.6em;
  height: 1.1em;
  margin-left: 4px;
  vertical-align: -0.2em;
  background: var(--accent);
  animation: rt-blink 1s steps(2, start) infinite;
}

@keyframes rt-write {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0 0 0 0); }
}

@keyframes rt-blink {
  to { visibility: hidden; }
}

.rt-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 6px;
}

.rt-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 11px 18px;
  border: 1px solid var(--line-2);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
  transition: border-color 0.15s, background-color 0.15s;
}

.rt-btn:hover {
  border-color: var(--accent);
}

.rt-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.rt-primary {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-ink);
}

.rt-primary:hover {
  background: #4ff0a0;
}

.rt-btn .rt-to {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 400;
  opacity: 0.75;
}

/* A thin line that runs while the browser leaves. */
.rt-progress {
  width: 100%;
  height: 2px;
  margin-top: 4px;
  overflow: hidden;
  background: var(--line);
}

.rt-progress::after {
  content: "";
  display: block;
  width: 40%;
  height: 100%;
  background: var(--accent);
  animation: rt-run 1.1s ease-in-out infinite;
}

@keyframes rt-run {
  from { transform: translateX(-100%); }
  to { transform: translateX(250%); }
}

@media (prefers-reduced-motion: reduce) {
  .rt-log li,
  .rt-cursor,
  .rt-progress::after {
    animation: none;
  }

  .rt-progress::after {
    width: 100%;
  }

  .rt-btn {
    transition: none;
  }
}
`;

// Drop comments and whitespace. Spaces before ":" stay, since ".a ::selection" needs its space.
const MIN = CSS.replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,])\s*/g, "$1")
  .trim();
