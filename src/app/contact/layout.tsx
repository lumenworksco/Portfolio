import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "https://braunf.com/contact/" },
  description:
    "Get in touch with Florian Braùn: open to internships, research collaborations and good conversations.",
  openGraph: {
    title: "Contact · Florian Braùn",
    description: "Open to internships, research collaborations and good conversations.",
    url: "https://braunf.com/contact/",
    // Nested metadata replaces the root layout's, so the share image, site name and
    // type are repeated here; without them the contact link previews with no image.
    type: "website",
    siteName: "Florian Braùn",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Florian Braùn" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.jpg"],
    title: "Contact · Florian Braùn",
    description: "Open to internships, research collaborations and good conversations.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
