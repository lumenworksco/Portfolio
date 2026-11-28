// Content for the home page (/). Statements come from content already published on
// braunf.com (src/data/lifeChapters.ts, src/data/achievements.ts) and the linked sites.
// Edit freely: the page lays itself out from this file.

export type Rich = { t: string; b?: boolean }[];

export const HERO = {
  hello: "Hello, I'm",
  name: "FLORIAN.",
  role: "Engineer, builder & co-founder",
  pitch: [
    { t: "Building " },
    { t: "privacy-first AI products", b: true },
    { t: ", " },
    { t: "algorithmic trading systems", b: true },
    { t: " and " },
    { t: "open-source ESP32 hardware", b: true },
    { t: ", from Leuven to Tsukuba." },
  ] as Rich,
  stats: [
    { value: "Top 50", label: "of 693, Editx Data & AI" },
    { value: "25", label: "DataCamp credentials" },
    { value: "6", label: "Languages" },
  ],
  badge: "Leuven ↔ Tsukuba",
};

/** The floating cards beside the portrait. */
export const NOW = [
  { n: "01", title: "CalmCampus", text: "Co-founder & CTO. On-device student wellbeing.", tag: "Building" },
  { n: "02", title: "Bubbly Doo", text: "Student Software Engineer.", tag: "Working" },
  { n: "03", title: "Next: Accenture → Tsukuba", text: "AI & Data internship from Feb 2027, then the Utsuro NLP lab from Oct 2027.", tag: "Upcoming" },
];

export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "builds", label: "Builds" },
  { id: "path", label: "Path" },
  { id: "matrix", label: "Matrix" },
  { id: "explore", label: "Explore" },
  { id: "contact", label: "Contact" },
] as const;

export const ABOUT = {
  eyebrow: "Engineer profile",
  title: "Background & Philosophy",
  paragraphs: [
    [
      { t: "I grew up in Luxembourg, finished the " },
      { t: "European Baccalaureate", b: true },
      { t: " at the European School of Luxembourg 1, and moved to Leuven for computer science: a first year at " },
      { t: "KU Leuven", b: true },
      { t: ", then the hands-on " },
      { t: "Applied Computer Science", b: true },
      { t: " programme at UCLL, on the AI and data engineering track." },
    ],
    [
      { t: "Alongside my studies I co-founded " },
      { t: "CalmCampus", b: true },
      { t: ", work as a Student Software Engineer at " },
      { t: "Bubbly Doo", b: true },
      { t: " and keep shipping my own apps and hardware. Next: an AI & Data internship at " },
      { t: "Accenture", b: true },
      { t: " in February 2027, then the " },
      { t: "NLP lab at the University of Tsukuba", b: true },
      { t: " as a research student from October 2027, ahead of a Master of Engineering there from April 2028." },
    ],
  ] as Rich[],
  quote:
    "I build my own apps end to end: ideation, technical planning, development, testing, release and iteration.",
  principles: [
    { n: "01", title: "Privacy first", text: "CalmCampus keeps student data on the phone. Nothing about an individual leaves the device." },
    { n: "02", title: "End to end", text: "Back-end services and APIs, front end, infrastructure, deployment and performance." },
    { n: "03", title: "Between worlds", text: "Dutch, French, English, German, Japanese, Spanish. Belgium, Luxembourg, Japan." },
  ],
};

export interface Flagship {
  id: string;
  kicker: string;
  title: string;
  text: string;
  stats: { value: string; label: string }[];
  layersTitle: string;
  layers: { tab: string; title: string; text: string; chips: string[] }[];
  link: { label: string; href: string };
}

export const FLAGSHIPS: Flagship[] = [
  {
    id: "velox",
    kicker: "Core system",
    title: "Velox — Algorithmic Trading System",
    text:
      "An algorithmic trading system now in its twelfth version: live strategies fed by a multi-stage signal pipeline and an ML ensemble, running as a Docker production stack.",
    stats: [
      { value: "6", label: "Live strategies" },
      { value: "18", label: "Pipeline stages" },
      { value: "4", label: "Model ensemble" },
      { value: "0.947", label: "Ensemble AUC" },
    ],
    layersTitle: "System layers",
    layers: [
      { tab: "L1: Signals", title: "18-stage signal pipeline", text: "Market data passes through eighteen stages before any strategy sees it.", chips: ["Python", "Pipelines"] },
      { tab: "L2: Models", title: "Four-model ML ensemble", text: "Four models combined into one ensemble, at an AUC of 0.947.", chips: ["ML", "Ensembles"] },
      { tab: "L3: Strategies", title: "Six live strategies", text: "Six strategies running live on the shared signal layer.", chips: ["Execution"] },
      { tab: "L4: Ops", title: "Docker production stack", text: "Packaged and run as a production stack. Version twelve, about 95,000 lines of Python.", chips: ["Docker", "Python"] },
    ],
    link: { label: "Read the code", href: "https://github.com/lumenworksco/-Velox" },
  },
  {
    id: "calmcampus",
    kicker: "Venture",
    title: "CalmCampus — On-Device Student Wellbeing",
    text:
      "A privacy-first wellness companion for students. It notices when stress is building from on-device signals and a short daily check-in, then offers brief evidence-based exercises. Developed in collaboration with KU Leuven KICK and Stuvo.",
    stats: [
      { value: "100%", label: "Data on device" },
      { value: "CTO", label: "Co-founder role" },
      { value: "KICK", label: "With KU Leuven KICK & Stuvo" },
      { value: "iOS", label: "Native SwiftUI" },
    ],
    layersTitle: "Product layers",
    layers: [
      { tab: "L1: Signals", title: "Passive on-device signals", text: "Notices stress building up from phone signals and a short daily check-in.", chips: ["On-device ML"] },
      { tab: "L2: Care", title: "Evidence-based exercises", text: "Brief exercises offered when they help, instead of a feed to scroll.", chips: ["Wellbeing"] },
      { tab: "L3: Privacy", title: "Privacy by design", text: "No individual surveillance, GDPR-conscious data handling, data stays on the phone.", chips: ["GDPR"] },
      { tab: "L4: App", title: "Native iOS rebuild", text: "Being rebuilt as a native SwiftUI app.", chips: ["SwiftUI"] },
    ],
    link: { label: "Visit cc.braunf.com", href: "https://cc.braunf.com" },
  },
  {
    id: "mabushi",
    kicker: "Hardware lab",
    title: "Mabushi Lab — Open-Source ESP32 Devices",
    text: "The engineering side: small open-source devices in C++, from RF sensing to tiny dashboards.",
    stats: [
      { value: "3", label: "Devices" },
      { value: "433", label: "MHz RF link" },
      { value: "ESP32", label: "Microcontroller" },
      { value: "C++", label: "Firmware" },
    ],
    layersTitle: "Devices",
    layers: [
      { tab: "CrossWave", title: "CrossWave", text: "Paired motion sensors talking over 433 MHz RF.", chips: ["RF", "Sensors"] },
      { tab: "NetworkSniffer", title: "NetworkSniffer", text: "An RF analyser with a live dashboard served from the chip itself.", chips: ["RF", "Web UI"] },
      { tab: "Pulsar", title: "Pulsar", text: "A portfolio dashboard on a tiny colour display.", chips: ["Display"] },
    ],
    link: { label: "See the devices", href: "https://research.braunf.com#engineering" },
  },
];

export const PATH = [
  { when: "Oct 2027 →", title: "Research student, then Master's", org: "University of Tsukuba, NLP lab", text: "Research student (研究生) in Prof. Utsuro's lab from October 2027, then the Master of Engineering in Intelligent and Mechanical Interaction Systems from April 2028.", next: true },
  { when: "Feb 2027 →", title: "AI & Data intern", org: "Accenture, Brussels", text: "Management Consulting internship in AI & Data.", next: true },
  { when: "Nov 2026 →", title: "Student Software Engineer", org: "Bubbly Doo", text: "Building software alongside my final year.", live: true },
  { when: "May 2026 →", title: "Information Manager", org: "NEXT Leuven", text: "Part of the IT team at one of Belgium's largest student entrepreneurship organisations.", live: true },
  { when: "Feb 2026 →", title: "Co-founder & CTO", org: "CalmCampus", text: "Data strategy, the ML approach and a privacy-first architecture.", live: true },
  { when: "Apr – Jun 2026", title: "Security Consultant", org: "i-Force, Brussels Airport", text: "Covert security testing." },
  { when: "2024 – 2027", title: "BASc Applied Computer Science", org: "UCLL, Leuven", text: "AI and data engineering track." },
  { when: "2024 – 2025", title: "Head of Events", org: "Insignia, UCLL", text: "Helped run events for UCLL's international student association." },
  { when: "2023 – 2024", title: "Computer science", org: "KU Leuven", text: "A first year of theory before moving to UCLL." },
  { when: "2012 – 2023", title: "European Baccalaureate", org: "European School of Luxembourg 1", text: "Founded and ran the IT club; head of IT for the pupils' committee." },
];

export const MATRIX_CATS = ["AI & data", "Products", "Hardware", "Competitions", "Leadership"] as const;
export type MatrixCat = (typeof MATRIX_CATS)[number];

export const MATRIX: { cat: MatrixCat; kicker: string; title: string; text: string; chips: string[]; year?: string; href?: string }[] = [
  { cat: "AI & data", kicker: "Trading", title: "Velox", text: "Algorithmic trading system with a four-model ML ensemble.", chips: ["Python", "ML", "Docker"], href: "https://github.com/lumenworksco/-Velox" },
  { cat: "AI & data", kicker: "Dataset tooling", title: "Project Silkworm", text: "A pipeline for building preference datasets.", chips: ["LLMs", "Data"], href: "https://github.com/lumenworksco/-Project-Silkworm" },
  { cat: "AI & data", kicker: "Credentials", title: "25 DataCamp credentials", text: "5 certifications, including Data Engineer and Data Scientist, and 20 courses.", chips: ["PyTorch", "LangChain", "NLP"], year: "2025–26", href: "https://data.braunf.com" },
  { cat: "Products", kicker: "Venture", title: "CalmCampus", text: "Privacy-first wellbeing companion for students.", chips: ["SwiftUI", "On-device"], year: "2026", href: "https://cc.braunf.com" },
  { cat: "Products", kicker: "Language", title: "Nihongo", text: "Offline Japanese learning app.", chips: ["Offline"], href: "https://nihongo.braunf.com" },
  { cat: "Products", kicker: "Game", title: "Go no Michi", text: "Go app with a Japanese interface and its own AI opponent.", chips: ["Game AI"], href: "https://go.braunf.com" },
  { cat: "Products", kicker: "macOS", title: "Tokn", text: "A macOS menu bar app.", chips: ["macOS"], href: "https://github.com/lumenworksco/-Tokn" },
  { cat: "Products", kicker: "macOS", title: "Feather", text: "An early-alpha macOS browser.", chips: ["macOS", "Browser"], href: "https://github.com/lumenworksco/-Feather" },
  { cat: "Hardware", kicker: "RF", title: "CrossWave", text: "Paired motion sensors over 433 MHz.", chips: ["ESP32", "C++"], href: "https://research.braunf.com#engineering" },
  { cat: "Hardware", kicker: "RF", title: "NetworkSniffer", text: "RF analyser with an on-chip live dashboard.", chips: ["ESP32", "C++"], href: "https://github.com/mabushi-lab/NetworkSniffer" },
  { cat: "Hardware", kicker: "Display", title: "Pulsar", text: "Portfolio dashboard on a tiny colour display.", chips: ["ESP32", "C++"], href: "https://github.com/mabushi-lab/Pulsar" },
  { cat: "Competitions", kicker: "National", title: "Editx Future of IT Leaders", text: "Top 50 of 693 in the Data & AI challenge, finalist.", chips: ["Data & AI"], year: "2025" },
  { cat: "Competitions", kicker: "Hackathon", title: "NeuroMedix", text: "Finalist: decoding EEG signals with machine learning.", chips: ["EEG", "ML"], year: "2026" },
  { cat: "Competitions", kicker: "24h hackathon", title: "Next Level Challenge", text: "AI investment app on the Claude API, scored 80/100.", chips: ["LLMs", "Fintech"], year: "2026" },
  { cat: "Competitions", kicker: "EU hackathon", title: "European Synbio Hackathon", text: "A nutrition app for the Agrifood track.", chips: ["Biotech"], year: "2024" },
  { cat: "Leadership", kicker: "Student org", title: "NEXT Leuven", text: "Information Manager on the IT team.", chips: ["Ops"], year: "2026" },
  { cat: "Leadership", kicker: "Student org", title: "Insignia", text: "Head of Events for UCLL's international student association.", chips: ["Events"], year: "2024–25" },
  { cat: "Leadership", kicker: "School", title: "ESL1 IT Club", text: "Founded and led the club: workshops and peer mentoring.", chips: ["Teaching"], year: "2022–23" },
];

export const CONTACT = {
  eyebrow: "Direct connect",
  title: ["Let's Build Something", "Worth Shipping."],
  text: "Starting at Accenture in February 2027, and always open to research collaborations and new opportunities.",
  email: "contact@braunf.com",
  links: [
    { label: "github.com/lumenworksco", href: "https://github.com/lumenworksco" },
    { label: "in/braunflorian25", href: "https://www.linkedin.com/in/braunflorian25/" },
    { label: "hf.co/iPwnds", href: "https://huggingface.co/iPwnds" },
  ],
};

/** The same quick links as the old home page. */
export const QUICK_LINKS = [
  { label: "CalmCampus", href: "https://cc.braunf.com" },
  { label: "DataCamp", href: "https://data.braunf.com" },
  { label: "Nihongo", href: "https://nihongo.braunf.com" },
  { label: "Go", href: "https://go.braunf.com" },
];

/** The two trading cards that lead to the projects and research sites, as on the old home page. */
export const GUIDES = [
  {
    id: "projects",
    title: "Personal Projects",
    caption: "Apps, tools and AI systems",
    href: "https://projects.braunf.com",
    img: "/cards/eevee-hd.webp",
    alt: "Eevee ex, Special Art Rare",
  },
  {
    id: "research",
    title: "Research",
    caption: "Papers and ESP32 hardware",
    href: "https://research.braunf.com",
    img: "/cards/reuniclus-hd.webp",
    alt: "Reuniclus, Art Rare",
  },
];

/** Footer links: every room of the site except the hidden terminal (press ` to open it). */
export const ROOMS = [
  { name: "Pokédex", href: "/pokedex/" },
  { name: "Now", href: "/pokedex/#now" },
  { name: "The orb", href: "/orb/" },
  { name: "Contact", href: "/contact/" },
  { name: "Projects", href: "https://projects.braunf.com" },
  { name: "Research", href: "https://research.braunf.com" },
  ...QUICK_LINKS.map((l) => ({ name: l.label, href: l.href })),
];
