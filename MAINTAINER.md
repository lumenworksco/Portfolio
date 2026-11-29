# Maintainer notes

Operational notes for [braunf.com](https://braunf.com). The site is a static export on GitHub Pages, reached through a Cloudflare Worker. This file does not change the site.

## Stack

- Next.js 16.1.6 (App Router, `output: "export"`, `trailingSlash: true`), React 19, TypeScript
- Tailwind CSS v4 (`@tailwindcss/postcss`)
- Framer Motion, WebGL via `ogl` (home orb), `lucide-react`
- Node.js 20 (CI and local)
- Hosting: GitHub Pages. `CNAME` is `braunf.com`. Deploy workflow: `.github/workflows/deploy.yml` (push to `master`, or `workflow_dispatch`)

Related site [data.braunf.com](https://data.braunf.com) is static HTML/CSS in `lumenworksco/_DataCamp`, not built from this repo.

## Install and build

```sh
npm ci          # CI; npm install is fine locally
npm run dev     # http://localhost:3000
npm run build   # static export
npm run lint
```

## Output folder

`out/`. The deploy job copies `CNAME` into `out/` and uploads that directory as the Pages artifact (`actions/upload-pages-artifact`, then `actions/deploy-pages`).

## Local link check

Serve the export, then crawl it. Do not point the checker at the `out/` directory path itself: an SVG filter in the home page (`url(%23n)`) is reported as a broken relative URL.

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

## Weekly baseline

Recorded 2026-11-29. Compare next week against these numbers. Lighthouse 13.6.0, mobile, default simulated throttling, headless Chrome.

Local link check of `out/`: **0 broken / 59 URLs** (linkinator exit 0).

Live crawls the same day also found **0 broken links** on braunf.com (30 URLs) and **0 broken links** on data.braunf.com (82 URLs). LinkedIn returned 999 and DataCamp certificate URLs returned a Cloudflare challenge (403). Those are bot walls, not 404s, and are not in the count.

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| https://braunf.com/ | 46 | 100 | 100 | 92 |
| https://braunf.com/pokedex/ | 86 | 96 | 100 | 100 |
| https://braunf.com/contact/ | 99 | 100 | 100 | 100 |
| https://braunf.com/music/ | 98 | 98 | 100 | 100 |
| https://data.braunf.com/ | 99 | 98 | 100 | 100 |
| https://data.braunf.com/certifications.html | 95 | 98 | 100 | 100 |
| https://data.braunf.com/courses.html | 92 | 98 | 100 | 100 |
| https://data.braunf.com/all.html | 100 | 98 | 100 | 100 |
| https://data.braunf.com/skills.html | 100 | 97 | 100 | 100 |
| https://data.braunf.com/foundations.html | 93 | 98 | 100 | 92 |
| https://data.braunf.com/specialization.html | 95 | 98 | 100 | 100 |

Home performance is dominated by Total Blocking Time (about 150s) and LCP (6.5s) while the orb animation runs. Leave the glowing-orb design as it is.
