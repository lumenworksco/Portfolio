import type { Metadata, Viewport } from "next";
import HomePage from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: { absolute: "Florian Braùn — Portfolio" },
  description:
    "Florian Braùn: engineer, builder and co-founder. Privacy-first AI products, algorithmic trading systems and open-source ESP32 hardware, from Leuven to Tsukuba.",
};

export const viewport: Viewport = {
  themeColor: "#070908",
};

export default function Page() {
  return <HomePage />;
}
