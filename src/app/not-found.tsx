import type { Metadata } from "next";
import Link from "next/link";

// Exported as out/404.html, which GitHub Pages serves for any unknown path.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const GREEN = "#2be38a";
const INK = "#03150b";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/pokedex/", label: "Pokédex" },
  { href: "/contact/", label: "Contact" },
];

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "18px",
        padding: "24px",
        textAlign: "center",
        background: `radial-gradient(600px 400px at 50% 40%, rgba(43,227,138,0.12), transparent 70%), #070908`,
        color: "rgba(255,255,255,0.7)",
      }}
    >
      <p
        aria-hidden="true"
        style={{
          margin: 0,
          fontSize: "clamp(110px, 28vw, 220px)",
          fontFamily: "var(--font-display), sans-serif",
          fontWeight: 800,
          lineHeight: 0.85,
          letterSpacing: "-0.05em",
          color: GREEN,
          textShadow: "0 0 60px rgba(43,227,138,0.35)",
        }}
      >
        404
      </p>
      <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 600, color: "#fff", fontFamily: "var(--font-display), sans-serif" }}>
        Nothing written here yet
      </h1>
      <p style={{ margin: 0, fontSize: "15px", maxWidth: "400px", lineHeight: 1.6 }}>
        The agents searched the whole site and could not find this page. Try one of these instead.
      </p>
      <nav aria-label="Pages" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "8px" }}>
        {LINKS.map((l, i) => (
          <Link
            key={l.href}
            href={l.href}
            style={{
              padding: "11px 18px",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: 600,
              textDecoration: "none",
              color: i === 0 ? INK : "rgba(255,255,255,0.85)",
              background: i === 0 ? GREEN : "transparent",
              border: `1px solid ${i === 0 ? GREEN : "rgba(255,255,255,0.18)"}`,
            }}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
