"use client";

import { useEffect } from "react";

// The orb and its seven chapters now open from the agent core on the home page.
// This route stays so old links keep working: /#chapters opens them straight away.
const TARGET = "/#chapters";

export default function OrbMoved() {
  useEffect(() => {
    window.location.replace(TARGET);
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "14px",
        padding: "24px",
        textAlign: "center",
        background: "#070908",
        color: "rgba(255,255,255,0.7)",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
      }}
    >
      <h1 style={{ fontSize: "22px", fontWeight: 600, color: "#fff" }}>The orb has moved</h1>
      <p style={{ fontSize: "14px", maxWidth: "420px", lineHeight: 1.6 }}>
        The orb and its seven chapters now open from the home page. Taking you there now.
      </p>
      <a href={TARGET} style={{ fontSize: "14px", color: "#2be38a", textDecoration: "underline" }}>
        Open the chapters
      </a>
    </main>
  );
}
