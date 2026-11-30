import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The orb has moved",
  description: "The orb and its seven chapters now open from the home page at braunf.com.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://braunf.com/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
