import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projects have moved",
  description: "Projects now live at projects.braunf.com.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://projects.braunf.com/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
