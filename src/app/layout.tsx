import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Inter, JetBrains_Mono, Permanent_Marker, Press_Start_2P, Space_Grotesk } from "next/font/google";
import "./globals.css";
// Every page's styles load once, here: they are small, and it keeps Next.js from
// preloading a linked page's CSS that then sits unused.
import "./home.css";
import "./room.css";
import "./pokedex/pokedex.css";
import "./contact/contact.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// The site's own type: Space Grotesk for display, JetBrains Mono for labels and data,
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
    default: "Florian Braùn",
    template: "%s · Florian Braùn",
  },
  description:
    "Engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
  keywords: [
    "Florian Braùn",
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
  authors: [{ name: "Florian Braùn", url: "https://braunf.com" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://braunf.com",
    siteName: "Florian Braùn",
    title: "Florian Braùn",
    description:
      "Engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Florian Braùn" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Florian Braùn",
    description:
      "Engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
    images: ["/og.jpg"],
  },
  robots: { index: true, follow: true },
  // Each page names its own address as the original, so copies (with or without the
  // trailing slash, or on a preview URL) count as the same page.
  alternates: { canonical: "./" },
  // Send the full address (not just the origin) to the sites it links to, so their back button can return here.
  referrer: "no-referrer-when-downgrade",
};

export const viewport: Viewport = {
  themeColor: "#070908",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The home page's boot script sets data-hb on <html> before hydration.
  return (
    <html lang="en" suppressHydrationWarning>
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
