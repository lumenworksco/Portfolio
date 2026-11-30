import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Inter, JetBrains_Mono, Permanent_Marker, Press_Start_2P, Space_Grotesk } from "next/font/google";
import "./globals.css";
// The contact page's styles load here, once: it keeps Next.js from preloading a
// linked page's CSS that then sits unused.
import "./room.css";
import "./contact/contact.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// The contact page's type: Space Grotesk for display, JetBrains Mono for labels and data,
// Permanent Marker for the hand-written greeting.
const display = Space_Grotesk({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const mono = JetBrains_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const marker = Permanent_Marker({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marker",
  display: "swap",
});

const pressStart2P = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://braunf.com"),
  title: {
    default: "Florian Braun",
    template: "%s · Florian Braun",
  },
  description:
    "Co-Founder, Engineer & Researcher. Building at the intersection of AI and entrepreneurship — Leuven, Belgium.",
  keywords: [
    "Florian Braun",
    "software engineer",
    "AI researcher",
    "entrepreneur",
    "Lumen Studio",
    "CalmCampus",
    "NLP",
    "machine learning",
    "Leuven",
  ],
  authors: [{ name: "Florian Braun", url: "https://braunf.com" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://braunf.com",
    siteName: "Florian Braun",
    title: "Florian Braun",
    description:
      "Co-Founder, Engineer & Researcher. Building at the intersection of AI and entrepreneurship.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Florian Braun" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Florian Braun",
    description:
      "Co-Founder, Engineer & Researcher. Building at the intersection of AI and entrepreneurship.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
  // Send the full address (not just the origin) to the sites it links to, so their back button can return here.
  referrer: "no-referrer-when-downgrade",
};

export const viewport: Viewport = {
  themeColor: "#070914",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${pressStart2P.variable} ${display.variable} ${mono.variable} ${marker.variable} antialiased`}>
        {children}
        {/* Vercel Web Analytics (cookieless page views) and Speed Insights (real visitors'
            loading times), on builds made by Vercel only: their scripts only exist there. */}
        {process.env.NEXT_PUBLIC_ON_VERCEL && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
