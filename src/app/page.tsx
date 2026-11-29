import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Permanent_Marker, Space_Grotesk } from "next/font/google";
import HomePage from "@/components/home/HomePage";
import "./home.css";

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

export const metadata: Metadata = {
  title: { absolute: "Florian Braùn — Portfolio" },
  description:
    "Florian Braùn: engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
};

export const viewport: Viewport = {
  themeColor: "#08080a",
};

export default function Page() {
  return (
    <div className={`${display.variable} ${mono.variable} ${marker.variable}`}>
      <HomePage />
    </div>
  );
}
