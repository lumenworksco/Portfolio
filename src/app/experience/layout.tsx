import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Experience has moved",
  description: "Experience is now the path on the home page at braunf.com.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://braunf.com/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
