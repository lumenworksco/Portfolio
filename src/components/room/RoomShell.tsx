"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// The frame every room shares with the home page: grid, grain, the pill navigation
// and the footer. Rooms put their own controls (music, eject) into `tools`.

const ROOMS = [
  { href: "/pokedex/", label: "Pokédex" },
  { href: "/music/", label: "Beats" },
  { href: "/contact/", label: "Contact" },
];

export default function RoomShell({
  room,
  current,
  tools,
  children,
}: {
  /** Shown after the slash in the bar, e.g. "pokedex". */
  room: string;
  /** Which room link to mark as the current page. */
  current: string;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();

  // Backtick opens the hidden terminal from every room, as on the home page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "`" && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== "INPUT" && tag !== "TEXTAREA") router.push("/terminal/");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="rm">
      <div className="rm-grid" aria-hidden="true" />
      <div className="rm-grain" aria-hidden="true" />

      <header className="rm-bar">
        <Link href="/" className="rm-home" aria-label="Florian Braùn, home">
          <span className="rm-mark" aria-hidden="true">
            FB
          </span>
          <span className="rm-name" aria-hidden="true">
            FLORIAN.
          </span>
        </Link>
        <span className="rm-crumb" aria-hidden="true">
          / <b>{room}</b>
        </span>
        <nav className="rm-links" aria-label="Rooms">
          <Link href="/">Home</Link>
          {ROOMS.map((r) => (
            <Link key={r.href} href={r.href} aria-current={r.href === current ? "page" : undefined}>
              {r.label}
            </Link>
          ))}
        </nav>
        {tools}
      </header>

      {children}

      <footer className="rm-foot">
        <nav aria-label="Elsewhere on braunf.com">
          <Link href="/">Home</Link>
          {ROOMS.map((r) => (
            <Link key={r.href} href={r.href}>
              {r.label}
            </Link>
          ))}
          <a href="https://projects.braunf.com">Projects</a>
          <a href="https://research.braunf.com">Research</a>
          <a href="https://braunf25.myportfolio.com" target="_blank" rel="noopener noreferrer">
            Photos ↗
          </a>
        </nav>
        <p>
          © 2016–{process.env.NEXT_PUBLIC_BUILD_YEAR} Florian Braùn. <span className="rm-press">Press</span>
          <span className="rm-tap">Tap</span>{" "}
          {/* The key is also a link, since phones have no backtick key. */}
          <Link href="/terminal/" className="rm-secret" aria-label="Open the hidden terminal">
            <kbd className="rm-press">`</kbd>
            <kbd className="rm-tap">&gt;_</kbd>
          </Link>{" "}
          for something hidden.
        </p>
      </footer>
    </div>
  );
}
