# Portfolio Hub

[![Deploy](https://github.com/lumenworksco/_Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/lumenworksco/_Portfolio/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)

Personal hub for [braunf.com](https://braunf.com): a black-and-red home page where a swarm of agents comes out of the glowing orb and works on the page, a WebGL glass orb that opens chapters of my life, and a Pokémon-style Pokédex of achievements, which also holds the doors to Beats and the photo portfolio.

## Pages

| Route | Description |
| --- | --- |
| `/` | Black-and-red portfolio that agents write as you scroll. The glowing orb is the agent core: 18 agent cursors circle it while the page is scanned. Each part of the page then starts empty, and as it scrolls into view writer agents select it, draw its box from the corner and type its text with a caret under their cursor, while the rest explore. The toolbar counts what's written and can tour the page, pause (shows everything at once) or send the agents back to orbit the core. Clicking empty space gathers the swarm; clicking the core opens the orb full screen with seven chapters of my life (school years, studies, building, research, work, off duty, say hello), and `/#chapters` opens them directly. Links to every room (trading cards for the projects and research sites, the Pokédex, Now, contact and the quick links). Press `` ` `` for the hidden terminal. |
| `/orb` | Redirects to `/#chapters`: the orb's seven chapters, opened on the home page |
| `/agent` | Redirects to `/#chapters` |
| `/research` | Redirects to [research.braunf.com](https://research.braunf.com), where the papers and the Mabushi Lab engineering work now live together |
| `/pokedex` | Pokémon start-menu themed Pokédex with two tabs: the searchable, filterable list of achievements (hackathons, awards, education, certifications) and **Now**, the current focus areas with live GitHub and Hugging Face activity (`/pokedex#now`). Two devices on the left edge open Beats (`/music`) and the photo portfolio |
| `/terminal` | Interactive terminal with commands |
| `/music` | Loops made on a Teenage Engineering PO-33 K.O.!, as a PO-33-style device: LCD, printed buttons and a 4x4 key bank that plays them |
| `/now` | Redirects to `/pokedex#now` |
| `/contact` | Email and project links |
| any other path | Black-and-red 404 page (`out/404.html`, which GitHub Pages serves for unknown paths) with links to home, the orb, the Pokédex and contact |

The Pokédex's Now tab shows live GitHub (and, on the Now tab, Hugging Face) activity, fetched client-side from public APIs.

## Related sites

Each of these is its own static site in its own repository.

| Site | What it is |
| --- | --- |
| [research.braunf.com](https://research.braunf.com) | Mabushi Lab: research papers first, open-source ESP32 hardware alongside |
| [projects.braunf.com](https://projects.braunf.com) | Lumen Studio: my personal projects portfolio |
| [cc.braunf.com](https://cc.braunf.com) | CalmCampus |
| [data.braunf.com](https://data.braunf.com) | DataCamp credentials |

## Tech Stack

- **Framework:** Next.js 16 (App Router, static export), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Animation:** Framer Motion, WebGL via [ogl](https://github.com/oframe/ogl) (the aurora background and the GLSL orb shader)
- **Icons:** lucide-react
- **Hosting:** GitHub Pages with a custom domain

## Getting Started

Requires Node.js 20+.

```sh
npm install
npm run dev     # http://localhost:3000
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build the static site into `out/` |
| `python3 -m http.server -d out 3000` | Preview the built site as GitHub Pages serves it (`npm run build` first; `next start` does not work with a static export) |
| `npm run lint` | Run ESLint |

## The home page (`/`)

Content lives in `src/data/home.ts`. `src/components/home/HomePage.tsx` lays out the page; `src/components/home/AgentSwarm.tsx` runs the cursors; `src/components/home/writer.ts` decides what gets typed and what gets drawn (two selector lists) and does it with CSS masks and clip-paths, so the DOM and layout never change. Explorers land on anything with a `data-layer` attribute. The swarm is choreography, not a model. The loader shows once per session, and with `prefers-reduced-motion` the agents start docked. Fonts: Space Grotesk, JetBrains Mono, Permanent Marker.

## The orb and its chapters

The agent core on the home page opens `src/components/home/OrbChapters.tsx`, a full-screen overlay (arrow keys or the orb turn the page, Escape closes). `src/components/agent/Ball.tsx` renders a full-canvas GLSL fragment shader (`ballShader.ts`) with ogl: a glass sphere with domain-warped pastel flow, a thin-film rim and a glow. It drifts on its own, leans toward the cursor, swirls near it and pops on click, and falls back to a CSS gradient ball when WebGL2 is unavailable. Each chapter in `src/data/lifeChapters.ts` supplies a colour palette that the orb blends to, plus the cards shown beside it. Every statement there comes from content already published on the sites.

Parked for later: an offline question-answering assistant (`src/lib/agentEngine.ts`, `src/data/agentKnowledge.ts`) and an earlier plasma-orb with shape morphing (`OrbGL.tsx`, `orbShader.ts`, `AgentOrb.tsx`, `Orb.tsx`). The page no longer uses them, but they stay in the repo and in history.

## Project Structure

```
src/
  app/         Routes (one folder per page) and global styles
  components/  Page components, UI primitives and the orb (components/agent)
  data/        Achievements, beat definitions, agent notes and life chapters
  lib/         Hooks, UI sound effects and the assistant engine
public/        Open Graph image, audio assets and the collector-card images
```

## Deployment

Pushes to `master` build and deploy to [braunf.com](https://braunf.com) through GitHub Actions (`.github/workflows/deploy.yml`). The domain is configured in `CNAME`.

## License

Code is released under the [MIT License](LICENSE). Personal content (text, photos, music and other media) is © Florian Braun, all rights reserved.
