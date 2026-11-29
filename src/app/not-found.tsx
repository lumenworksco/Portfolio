import type { Metadata } from "next";
import Link from "next/link";
import { RouteStyles } from "./_routes/styles";
import MissingPath from "./_routes/MissingPath";

// Exported as out/404.html, which GitHub Pages serves for any unknown path.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/pokedex/", label: "Pokédex" },
  { href: "/contact/", label: "Contact" },
];

export default function NotFound() {
  return (
    <main className="rt-shell">
      <RouteStyles />
      <div className="rt-grid" aria-hidden="true" />
      <div className="rt-grain" aria-hidden="true" />
      <div className="rt-card">
        <p className="rt-marker">
          {"// "}
          <span>404</span>
        </p>
        <p className="rt-big" aria-hidden="true">
          404
        </p>
        <h1 className="rt-title">Nothing written here yet</h1>
        <p className="rt-text">The agents searched the whole site and could not find this page. Try one of these instead.</p>
        <ul className="rt-log" aria-label="What the agents did">
          <li>
            <b>search</b>
            <span>
              looking for <MissingPath />
            </span>
          </li>
          <li>
            <b>search</b>
            <span>checked / · /pokedex/ · /music/ · /contact/</span>
          </li>
          <li>
            <b>search</b>
            <span>0 matches</span>
          </li>
          <li>
            <b>writer</b>
            <span>
              nothing to write
              <span className="rt-cursor" aria-hidden="true" />
            </span>
          </li>
        </ul>
        <nav aria-label="Pages" className="rt-links">
          {LINKS.map((l, i) => (
            <Link key={l.href} href={l.href} className={i === 0 ? "rt-btn rt-primary" : "rt-btn"}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
