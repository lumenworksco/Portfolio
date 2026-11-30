import type { NextConfig } from "next";
import { execSync } from "node:child_process";

// The Pokédex shows when it was last updated. Rather than a date someone has to remember to
// bump, take it from the last commit that touched the achievements data. Vercel clones only
// the latest commits, so a shallow clone first fetches the rest of the history; if that fails
// (or git is unavailable) the page falls back to POKEDEX_UPDATED_FALLBACK in
// src/data/achievements.ts rather than show a wrong date.
const git = (args: string) =>
  execSync(`git ${args}`, { stdio: ["ignore", "pipe", "ignore"], timeout: 30_000 }).toString().trim();

function lastDataUpdate(): string {
  try {
    if (git("rev-parse --is-shallow-repository") === "true") {
      try {
        git("fetch --unshallow --quiet");
      } catch {
        return "";
      }
    }
    const out = git("log -1 --format=%cs -- src/data/achievements.ts");
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : "";
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // Pin Turbopack to this folder, so a lockfile elsewhere (or a sibling worktree) can't
  // make it guess the wrong project root.
  turbopack: { root: process.cwd() },
  env: {
    NEXT_PUBLIC_POKEDEX_UPDATED: lastDataUpdate(),
    // Vercel sets VERCEL=1 while it builds. Analytics only loads there: elsewhere its script
    // (served by Vercel at /_vercel/insights) doesn't exist.
    NEXT_PUBLIC_ON_VERCEL: process.env.VERCEL ? "1" : "",
    // The footers' copyright runs from 2016, when Florian started in computer science,
    // to the year the site was built, so it never needs bumping by hand.
    NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
  },
};

export default nextConfig;
