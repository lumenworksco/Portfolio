import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The orb",
  description: "A WebGL glass orb that opens seven chapters of Florian Braùn's life.",
  openGraph: { title: "The orb · Florian Braùn", url: "https://braunf.com/orb" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
