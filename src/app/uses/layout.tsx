import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Uses has moved",
  description: "The uses page became Now, which lives inside the Pokédex at braunf.com/pokedex.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://braunf.com/pokedex/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
