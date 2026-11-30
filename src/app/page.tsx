import type { Metadata, Viewport } from "next";
import HomePage from "@/components/home/HomePage";
import { personJsonLd } from "@/lib/siteSummary";

export const metadata: Metadata = {
  title: { absolute: "Florian Braùn — Portfolio" },
  description:
    "Florian Braùn: engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
};

export const viewport: Viewport = {
  themeColor: "#070908",
};

export default function Page() {
  return (
    <>
      {/* Who the site is about, for search engines and AI assistants. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()).replace(/</g, "\\u003c") }}
      />
      <HomePage />
    </>
  );
}
