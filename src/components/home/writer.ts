// The "agents write the page" effect. Elements are tagged at runtime as either
//   type: text that is revealed line by line, left to right, like it is being typed
//   draw: a box (card, button, tile) that is revealed from its top-left corner
// Nothing in the DOM is rewritten: typing is a CSS mask built from the text's line boxes,
// drawing is a clip-path, and both are removed again once the element is written. Pending
// elements keep their size, so the layout never jumps while the agents work.

export type Kind = "type" | "draw";

/** Text the agents type. Order in the page decides the writing order, not this list. */
export const TYPE_SEL = [
  ".hp-hello",
  ".hp-role",
  ".hp-pitch",
  ".hp-stats dd",
  ".hp-stats dt",
  ".hp-now-head",
  ".hp-now-meta",
  ".hp-now-card h2",
  ".hp-now-card p:last-child",
  ".hp-marker",
  ".hp-eyebrow",
  ".hp-h2",
  ".hp-lede",
  ".hp-about-text p",
  ".hp-about-text blockquote",
  ".hp-principles h3",
  ".hp-principles p",
  ".hp-flag-title",
  ".hp-flag-text",
  ".hp-tiles dd",
  ".hp-tiles dt",
  ".hp-mono-title",
  ".hp-mono-sub",
  ".hp-path-when",
  ".hp-path h3",
  ".hp-path p",
  ".hp-grid h3",
  ".hp-grid p:not(.hp-cell-meta)",
  ".hp-guide-title",
  ".hp-guide-cap",
  ".hp-door b",
  ".hp-door > span > span",
  ".hp-email",
  ".hp-foot p",
].join(",");

/** Boxes the agents draw. */
export const DRAW_SEL = [
  ".hp-giant",
  ".hp-name",
  ".hp-btn",
  ".hp-quick a",
  ".hp-now-card",
  ".hp-principles li",
  ".hp-flag",
  ".hp-chip-red",
  ".hp-flag-link",
  ".hp-tiles div",
  ".hp-tabs button",
  ".hp-layer",
  ".hp-chips span",
  ".hp-path li",
  ".hp-path-live",
  ".hp-filters button",
  ".hp-grid li",
  ".hp-tcard",
  ".hp-dex",
  ".hp-door",
  ".hp-contact-links a",
  ".hp-foot nav a",
].join(",");

/** Tag every writable element and return them in page order. */
export function tagPage(root: ParentNode = document): HTMLElement[] {
  const scope = root.querySelector(".hp");
  if (!scope) return [];
  const out: HTMLElement[] = [];
  scope.querySelectorAll<HTMLElement>(`${DRAW_SEL},${TYPE_SEL}`).forEach((el) => {
    if (el.closest(".hp-nav, .sw-bar, .sw-layer")) return;
    el.dataset.w = el.matches(DRAW_SEL) ? "draw" : "type";
    out.push(el);
  });
  return out;
}

export interface Line {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The element's text lines, relative to its own box. */
export function textLines(el: HTMLElement): Line[] {
  const box = el.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(el);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
  const lines: Line[] = [];
  for (const r of rects) {
    const top = r.top - box.top;
    const line = lines.find((l) => Math.abs(l.y + l.h / 2 - (top + r.height / 2)) < r.height * 0.5);
    if (line) {
      const left = Math.min(line.x, r.left - box.left);
      const right = Math.max(line.x + line.w, r.right - box.left);
      const t = Math.min(line.y, top);
      const b = Math.max(line.y + line.h, top + r.height);
      line.x = left;
      line.w = right - left;
      line.y = t;
      line.h = b - t;
    } else {
      lines.push({ x: r.left - box.left, y: top, w: r.width, h: r.height });
    }
  }
  lines.sort((a, b) => a.y - b.y || a.x - b.x);
  if (!lines.length) lines.push({ x: 0, y: 0, w: box.width, h: box.height });
  // Pad a little so descenders and italics are not shaved off.
  return lines.map((l) => ({ x: l.x - 2, y: l.y - 3, w: l.w + 6, h: l.h + 6 }));
}

/**
 * Reveal `p` (0..1) of the typed text through a mask. Returns where the caret is, in
 * viewport coordinates, so the writing agent can sit on it.
 */
export function maskTo(el: HTMLElement, lines: Line[], p: number) {
  const total = lines.reduce((s, l) => s + l.w, 0);
  let left = p * total;
  const imgs: string[] = [];
  const sizes: string[] = [];
  const pos: string[] = [];
  let caret = { x: 0, y: 0, h: lines[0].h };
  for (const l of lines) {
    const vis = Math.max(0, Math.min(l.w, left));
    left -= l.w;
    if (vis > 0) {
      const partial = vis < l.w - 0.5;
      imgs.push(partial ? "linear-gradient(90deg,#000 calc(100% - 10px),transparent)" : "linear-gradient(#000,#000)");
      sizes.push(`${vis.toFixed(1)}px ${l.h.toFixed(1)}px`);
      pos.push(`${l.x.toFixed(1)}px ${l.y.toFixed(1)}px`);
      caret = { x: l.x + vis, y: l.y, h: l.h };
    }
  }
  if (!imgs.length) {
    imgs.push("linear-gradient(transparent,transparent)");
    sizes.push("0 0");
    pos.push("0 0");
    caret = { x: lines[0].x, y: lines[0].y, h: lines[0].h };
  }
  const s = el.style as CSSStyleDeclaration & Record<string, string>;
  const image = imgs.join(",");
  s.webkitMaskImage = image;
  s.maskImage = image;
  s.webkitMaskSize = sizes.join(",");
  s.maskSize = sizes.join(",");
  s.webkitMaskPosition = pos.join(",");
  s.maskPosition = pos.join(",");
  s.webkitMaskRepeat = "no-repeat";
  s.maskRepeat = "no-repeat";
  const box = el.getBoundingClientRect();
  return { x: box.left + caret.x, y: box.top + caret.y, h: caret.h };
}

/** Reveal `p` of a box from its top-left corner. Returns the drawing corner. */
export function clipTo(el: HTMLElement, p: number) {
  const e = 1 - Math.pow(1 - p, 2);
  const right = (1 - e) * 100;
  const bottom = (1 - Math.min(1, e * 1.25)) * 100;
  el.style.clipPath = `inset(0 ${right.toFixed(2)}% ${Math.max(0, bottom).toFixed(2)}% 0)`;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width * e, y: r.top + r.height * Math.min(1, e * 1.25) };
}

/**
 * CSS that hides everything still to be written. It is rendered with the page, so it
 * applies before React hydrates; an inline script switches it on (see HomePage).
 */
export const PENDING_CSS = `
html[data-hb="on"] .hp :is(${TYPE_SEL}):not([data-done]){-webkit-mask-image:linear-gradient(transparent,transparent);mask-image:linear-gradient(transparent,transparent);pointer-events:none}
html[data-hb="on"] .hp :is(${DRAW_SEL}):not([data-done]){clip-path:inset(0 100% 100% 0);pointer-events:none}
html:not([data-hb-scan]) .sw-loader{display:none}
`;

/**
 * Runs before the page is painted: decides whether the page starts empty (to be
 * written) and whether the scanning intro plays. If the app never starts, everything
 * is shown again after a few seconds.
 */
export const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.hb="done";return}d.dataset.hb="on";var s=null;try{s=sessionStorage.getItem("hb-scanned")}catch(e){}if(!s)d.dataset.hbScan="1";setTimeout(function(){if(!window.__hbAlive){d.dataset.hb="done";delete d.dataset.hbScan}},6000)}catch(e){}})();`;

/** Mark an element written and drop the temporary styles. */
export function finish(el: HTMLElement) {
  const s = el.style as CSSStyleDeclaration & Record<string, string>;
  s.webkitMaskImage = "";
  s.maskImage = "";
  s.webkitMaskSize = "";
  s.maskSize = "";
  s.webkitMaskPosition = "";
  s.maskPosition = "";
  s.webkitMaskRepeat = "";
  s.maskRepeat = "";
  s.clipPath = "";
  el.dataset.done = "";
}

/** How long writing an element takes, before the speed-up when many are waiting. */
export function durationOf(el: HTMLElement, kind: Kind) {
  if (kind === "draw") return 420;
  const chars = (el.textContent || "").trim().length;
  return Math.max(300, Math.min(1600, chars * 18));
}

/** A short name for the selection box label. */
export function labelOf(el: HTMLElement) {
  if (el.dataset.layer) return el.dataset.layer;
  const cls = Array.from(el.classList).find((c) => c.startsWith("hp-"));
  return `${el.tagName.toLowerCase()}${cls ? "." + cls.slice(3) : ""}`;
}
