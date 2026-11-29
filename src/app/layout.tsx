import type { Metadata, Viewport } from "next";
import { Inter, Press_Start_2P } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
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
  // Send the full address (not just the origin) to the sites it links to, so their back button can return here.
  referrer: "no-referrer-when-downgrade",
};

export const viewport: Viewport = {
  themeColor: "#070914",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The home page's boot script sets data-hb on <html> before hydration.
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${pressStart2P.variable} antialiased`}>{children}</body>
    </html>
  );
}
