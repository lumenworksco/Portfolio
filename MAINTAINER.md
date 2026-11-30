# Maintainer notes

Operational notes for [braunf.com](https://braunf.com). The site is a static export hosted on Vercel. This file does not change the site.

## Stack

- Next.js 16.1.6 (App Router, `output: "export"`, `trailingSlash: true`), React 19, TypeScript
- Tailwind CSS v4 (`@tailwindcss/postcss`)
- Framer Motion, WebGL via `ogl` (home orb), `lucide-react`
- Vercel Web Analytics and Speed Insights (`@vercel/analytics`, `@vercel/speed-insights`), loaded only on builds made by Vercel (`NEXT_PUBLIC_ON_VERCEL`, set in `next.config.ts`)
- Hosting: Vercel, project `braunf250/portfolio`, connected to `lumenworksco/Portfolio`. Domains are set in the Vercel project (Settings → Domains); there is no `CNAME` file or deploy workflow any more

Related sites, each built from its own repository: [research.braunf.com](https://research.braunf.com), [projects.braunf.com](https://projects.braunf.com), [calmcampus.app](https://calmcampus.app) and [data.braunf.com](https://data.braunf.com) (static HTML/CSS in `lumenworksco/_DataCamp`).

## Install and build

```sh
npm ci          # npm install is fine locally
npm run dev     # http://localhost:3000, with hot reload
npm run build   # static export into out/
npm run lint
npx tsc --noEmit
```

## Deploy

- A push to `master` deploys to production (braunf.com).
- Every other branch and every pull request gets its own preview URL, posted on the pull request.
- Previews sit behind Vercel login. From the command line, read one with `vercel curl <path> --deployment <preview-url>`.
- Vercel detects Next.js on its own: it runs `npm run build` and serves `out/`. `out/404.html` answers unknown paths.
- **Rollback:** Vercel dashboard → Deployments → an earlier production deployment → *Promote to Production*. Or run `vercel rollback`.
- **Pokédex date:** the Pokédex's "updated" date comes from git history. Vercel clones only recent commits, so `next.config.ts` fetches the full history first. If that fails, the page falls back to `POKEDEX_UPDATED_FALLBACK` in `src/data/achievements.ts`.

## Branches

| Branch | Vercel | Address |
| --- | --- | --- |
| `master` | Production | braunf.com (everyone) |
| `dev` | Preview | dev.braunf.com (behind Vercel login) |
| anything else | Preview | its own URL, posted on the pull request |

Work happens on `page/*` branches (one per page) and merges into `dev`. Merging `dev` into `master` puts it live. To ship one finished piece ahead of the rest, make a small `release/*` branch off `master` with only that piece, as was done for Contact (PR #4) and Terminal (PR #5).

## What is live

| Page | On braunf.com |
| --- | --- |
| `/contact/` | New design (PR #4, 2026-11-30) |
| `/terminal/` | New design with the Matcha Night setup (PR #5, 2026-11-30) |
| `/`, `/pokedex/`, `/music/` | Previous design; the redesign is on `dev` |

## Local link check

Serve the export, then crawl it. Do not point the checker at the `out/` directory path itself: an SVG filter in the home page (`url(%23n)`) is reported as a broken relative URL. `python3 -m http.server` redirects `/contact` to `/contact/` the way Vercel does.

```sh
npm run build
python3 -m http.server 3456 --directory out
```

In another shell:

```sh
npx linkinator \
  http://127.0.0.1:3456/ \
  http://127.0.0.1:3456/pokedex/ \
  http://127.0.0.1:3456/contact/ \
  http://127.0.0.1:3456/music/ \
  http://127.0.0.1:3456/terminal/ \
  http://127.0.0.1:3456/agent/ \
  http://127.0.0.1:3456/now/ \
  http://127.0.0.1:3456/research/ \
  --recurse --check-css --timeout 20000 --skip "%23n"
```

Exit 0 with no `[404]` lines means the crawl is clean. HTTP 999 from LinkedIn is bot protection, not a broken link.

To crawl the live site, start from `https://www.braunf.com/`. The bare domain currently redirects to `www`, and a crawl that starts at `https://braunf.com/` won't follow links onto the other host.

## Weekly baseline

Recorded 2026-11-30, after the Vercel move and the new Contact and Terminal pages. Compare next week against these numbers. Lighthouse 13.6.0, mobile, default simulated throttling, headless Chrome.

Local link check of `out/` (master at `c42f2c9`): **0 broken / 73 URLs**. Live crawl of www.braunf.com: **0 broken / 46 URLs**.

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| https://braunf.com/ | 48 | 100 | 100 | 92 |
| https://braunf.com/pokedex/ | 84 | 96 | 100 | 100 |
| https://braunf.com/contact/ | 99 | 96 | 100 | 100 |
| https://braunf.com/music/ | 88 | 98 | 100 | 100 |
| https://braunf.com/terminal/ | 99 | 87 | 100 | 63 |
| https://data.braunf.com/ | 98 | 98 | 100 | 100 |
| https://data.braunf.com/certifications.html | 94 | 98 | 100 | 100 |
| https://data.braunf.com/courses.html | 84 | 98 | 100 | 100 |
| https://data.braunf.com/all.html | 99 | 98 | 100 | 100 |
| https://data.braunf.com/skills.html | 99 | 97 | 100 | 100 |
| https://data.braunf.com/foundations.html | 93 | 98 | 100 | 92 |
| https://data.braunf.com/specialization.html | 94 | 98 | 100 | 100 |

Notes on these numbers:

- **Home:** performance is held down by Total Blocking Time (about 1.5 s) and LCP (7.9 s) while the orb animation runs. Leave the glowing-orb design as it is.
- **Terminal SEO 63:** this is on purpose. The page carries `noindex, nofollow` because it is the hidden page.
- **Terminal accessibility 87:** the command input has no label, and the faint output text (`rgba(255,255,255,0.32)`) fails contrast.
- **Contact accessibility 96:** the small coloured agent name tags fail contrast.
- **Compared with 2026-11-29:** Contact's accessibility dropped from 100 to 96 and Beats' performance from 98 to 88. data.braunf.com courses dropped from 92 to 84. Check these again next week before acting on them, since a single Lighthouse run varies.
