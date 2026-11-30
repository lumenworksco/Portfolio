import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Beats has moved",
  description: "Beats now lives at braunf.com/music.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://braunf.com/music/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
