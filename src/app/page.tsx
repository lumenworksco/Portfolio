import type { Metadata } from "next";
import { JetBrains_Mono, Zen_Kaku_Gothic_New } from "next/font/google";
import HomeBuild from "@/components/home/HomeBuild";
import "./home.css";

const display = Zen_Kaku_Gothic_New({
  weight: ["400", "700", "900"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  preload: true,
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { absolute: "Florian Braun" },
  description:
    "Florian Braun builds software, small hardware and, now and then, a company. Applied Computer Science in Leuven, NLP research student at the University of Tsukuba, co-founder and CTO of CalmCampus.",
};

export default function Page() {
  return (
    <div className={`${display.variable} ${mono.variable}`}>
      <HomeBuild />
    </div>
  );
}
