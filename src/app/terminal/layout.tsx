import type { Metadata } from "next";
import { preload } from "react-dom";
import "./terminal.css";

export const metadata: Metadata = {
  title: "Terminal",
  description: "Interactive terminal for braunf.com.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  // Every line is set in Matcha Term (font-display: block), so ask for it with the HTML
  // instead of after the stylesheets: on a phone that is seconds earlier.
  for (const w of ["regular", "bold"])
    preload(`/terminal/fonts/matcha-term-${w}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous", fetchPriority: "high" });
  return <>{children}</>;
}
