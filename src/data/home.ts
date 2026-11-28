// Content for the home page (/). Every statement here comes from content already published
// on braunf.com (src/data/lifeChapters.ts, src/data/achievements.ts) or the linked sites.
//
// Each section also carries the build log the agent panel replays when the section is built.
// The log is a scripted replay of how the page is put together, not a live model.

export interface Build {
  /** The section id, also the anchor (#id) and the command-bar keyword. */
  id: string;
  /** Name shown in the agent log and the command bar. */
  name: string;
  /** Extra words the command bar accepts for this section. */
  aliases: string[];
  /** Log lines streamed while the section is a wireframe. */
  log: string[];
}

export const BUILDS: Build[] = [
  {
    id: "hello",
    name: "hello",
    aliases: ["home", "top", "intro", "hero"],
    log: [
      "read src/data/lifeChapters.ts",
      "found 7 chapters, 27 entries",
      "set name in Zen Kaku Gothic New 900",
      "set katakana reading, vertical",
      "write intro, 3 sentences",
    ],
  },
  {
    id: "builds",
    name: "builds",
    aliases: ["projects", "work", "apps", "calmcampus", "velox", "hardware"],
    log: [
      "query projects.braunf.com",
      "rank by how much is shipped",
      "pin CalmCampus, Velox, Mabushi Lab",
      "add Nihongo and the Go app",
      "fold 3 smaller tools into one line",
    ],
  },
  {
    id: "path",
    name: "path",
    aliases: ["timeline", "experience", "education", "cv", "tsukuba", "about"],
    log: [
      "read chapters: school, studies, work",
      "sort newest first",
      "keep 7 stops from Luxembourg to Tsukuba",
    ],
  },
  {
    id: "recognition",
    name: "recognition",
    aliases: ["awards", "hackathons", "certifications", "achievements"],
    log: [
      "open src/data/achievements.ts",
      "filter: award, hackathon, cert",
      "keep results with a number attached",
    ],
  },
  {
    id: "offduty",
    name: "off duty",
    aliases: ["hobbies", "offduty", "go", "film", "watches", "music", "beats"],
    log: ["read chapter: off duty", "link the PO-33 beats", "list languages"],
  },
  {
    id: "contact",
    name: "contact",
    aliases: ["email", "hello", "mail", "linkedin", "github", "hire"],
    log: ["read chapter: say hello", "check 4 links", "leave the door open"],
  },
];

export const INTRO = {
  name: ["Florian", "Braun"],
  kana: "フロリアン・ブラウン",
  lead:
    "I build software, small hardware and, now and then, a company.",
  body:
    "Final-year Applied Computer Science student in Leuven, research student in an NLP lab at the University of Tsukuba, and co-founder and CTO of CalmCampus. Raised in Luxembourg, working between Belgium and Japan.",
  facts: [
    { value: "Leuven", label: "Based in" },
    { value: "June 2027", label: "Graduating" },
    { value: "Open", label: "To internships and research work" },
  ],
};

export interface Project {
  name: string;
  role: string;
  text: string;
  stack: string;
  href: string;
  linkLabel: string;
}

export const FLAGSHIPS: Project[] = [
  {
    name: "CalmCampus",
    role: "Co-founder and CTO, since February 2026",
    text:
      "A privacy-first wellness companion for students. It notices when stress is building from on-device signals and a short daily check-in, then offers brief evidence-based exercises. All data stays on the phone. Started in the KU Leuven KICK Challenge with KU Leuven Stuvo.",
    stack: "SwiftUI, on-device ML, privacy by design",
    href: "https://cc.braunf.com",
    linkLabel: "Visit cc.braunf.com",
  },
  {
    name: "Velox",
    role: "Solo build",
    text: "An algorithmic trading system, now in its twelfth version: six live strategies, an 18-stage signal pipeline and a four-model ML ensemble.",
    stack: "Python, Docker",
    href: "https://github.com/lumenworksco/-Velox",
    linkLabel: "Read the code",
  },
  {
    name: "Mabushi Lab hardware",
    role: "Open-source ESP32 devices",
    text:
      "CrossWave pairs motion sensors over 433 MHz RF. NetworkSniffer is an RF analyser with a live dashboard served from the chip. Pulsar puts a portfolio dashboard on a tiny colour display.",
    stack: "C++, ESP32, RF",
    href: "https://research.braunf.com#engineering",
    linkLabel: "See the devices",
  },
];

export const SMALLER: Project[] = [
  {
    name: "Nihongo",
    role: "Offline Japanese learning app",
    text: "Works fully offline.",
    stack: "",
    href: "https://nihongo.braunf.com",
    linkLabel: "Open Nihongo",
  },
  {
    name: "Go no Michi",
    role: "Go app with its own AI opponent",
    text: "A Japanese interface, made while learning the game.",
    stack: "",
    href: "https://go.braunf.com",
    linkLabel: "Play a game",
  },
];

export const ALSO_BUILT =
  "Also Tokn, a macOS menu bar app; Feather, an early-alpha macOS browser; and Project Silkworm, a preference-dataset pipeline.";

export interface Stop {
  when: string;
  what: string;
  where: string;
  text: string;
}

export const PATH: Stop[] = [
  {
    when: "Oct 2026 onward",
    what: "Research student",
    where: "University of Tsukuba, NLP lab",
    text: "Japanese pragmatics and LLM evaluation, ahead of a Master of Engineering there from April 2028.",
  },
  {
    when: "May 2026 onward",
    what: "IT team",
    where: "NEXT Leuven",
    text: "Infrastructure and internal tooling for one of Belgium's largest student entrepreneurship organisations.",
  },
  {
    when: "Feb 2026 onward",
    what: "Co-founder and CTO",
    where: "CalmCampus",
    text: "Data strategy, the ML approach and a privacy-first architecture.",
  },
  {
    when: "Sep 2024 onward",
    what: "Student organiser",
    where: "Insignia, UCLL",
    text: "Social media, then head of events, now head of logistics for its Culture Fest.",
  },
  {
    when: "2024 to 2027",
    what: "BASc Applied Computer Science",
    where: "UCLL, Leuven",
    text: "AI and data engineering track.",
  },
  {
    when: "2023 to 2024",
    what: "Computer science, first year",
    where: "KU Leuven",
    text: "Then moved to UCLL for a more hands-on programme.",
  },
  {
    when: "2012 to 2023",
    what: "European Baccalaureate",
    where: "European School of Luxembourg 1",
    text: "Founded and ran the school's IT club, and led IT for the pupils' committee.",
  },
];

export interface Award {
  figure: string;
  title: string;
  text: string;
  href?: string;
}

export const RECOGNITION: Award[] = [
  {
    figure: "Top 50 of 693",
    title: "Future of IT Leaders: Data & AI, 2025",
    text: "Finalist in Editx's national challenge for young IT talent.",
  },
  {
    figure: "Finalist",
    title: "NeuroMedix hackathon, 2026",
    text: "Decoded EEG signals with machine learning, with a small team.",
  },
  {
    figure: "80 / 100",
    title: "Next Level Challenge, 2026",
    text: "An AI investment app built on the Claude API in 24 hours.",
  },
  {
    figure: "25",
    title: "DataCamp credentials",
    text: "Including the Data Engineer and Data Scientist certifications.",
    href: "https://data.braunf.com",
  },
];

export const OFF_DUTY = [
  { title: "Film", text: "Shoots on film." },
  { title: "Watches", text: "Collects mechanical watches." },
  { title: "Go", text: "Around 25 kyu, and climbing." },
  { title: "Beats", text: "Loops made on a PO-33 K.O.", href: "/music/", linkLabel: "Listen" },
];

export const LANGUAGES =
  "Dutch and French natively, English at C1, German A2, Japanese N5, Spanish A1.";

export const CONTACT = [
  { label: "Email", value: "contact@braunf.com", href: "mailto:contact@braunf.com" },
  { label: "LinkedIn", value: "braunflorian25", href: "https://www.linkedin.com/in/braunflorian25/" },
  { label: "GitHub", value: "lumenworksco", href: "https://github.com/lumenworksco" },
  { label: "Hugging Face", value: "iPwnds", href: "https://huggingface.co/iPwnds" },
];

/** Other rooms of the site, offered by the command bar and the footer. */
export const ROOMS = [
  { name: "pokédex", aliases: ["pokedex", "dex"], href: "/pokedex/", text: "Every award, role and course" },
  { name: "now", aliases: ["activity", "live"], href: "/pokedex/#now", text: "Live GitHub activity" },
  { name: "terminal", aliases: ["shell", "cli"], href: "/terminal/", text: "The site as a shell" },
  { name: "orb", aliases: ["chapters", "classic"], href: "/orb/", text: "The old home: a glass orb" },
  { name: "projects site", aliases: ["lumen", "lumen studio"], href: "https://projects.braunf.com", text: "Every project in full" },
  { name: "lab", aliases: ["research", "mabushi"], href: "https://research.braunf.com", text: "Mabushi Lab" },
];
