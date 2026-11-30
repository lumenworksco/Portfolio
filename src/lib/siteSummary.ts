// What the site says about Florian, in forms machines read: plain Markdown for
// /llms.txt and schema.org JSON-LD for the home page. Everything comes from
// src/data/home.ts, so neither can drift from what the page shows.

import { ABOUT, CONTACT, FLAGSHIPS, GUIDES, HERO, MATRIX, NOW, PATH, QUICK_LINKS, type Rich } from "@/data/home";

export const SITE_URL = "https://braunf.com";
export const NAME = "Florian Braùn";

const plain = (r: Rich) => r.map((p) => p.t).join("");
const pitch = plain(HERO.pitch);

/** The six languages, as the About section lists them. */
const languages = (ABOUT.principles.find((p) => p.title === "Between worlds")?.text ?? "")
  .split(".")[0]
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const PAGES = [
  { title: "Home", path: "/", text: "Who Florian is, flagship builds, career path and a matrix of projects and competitions." },
  { title: "Pokédex", path: "/pokedex/", text: "Every achievement logged so far: hackathons, awards, education, certifications and roles. Its Now tab shows current focus and live GitHub and Hugging Face activity." },
  { title: "Beats", path: "/music/", text: "Loops made on a Teenage Engineering PO-33 K.O.!, playable on a model of the device." },
  { title: "Contact", path: "/contact/", text: "Email, LinkedIn and GitHub." },
];

export function llmsTxt(): string {
  const out: string[] = [];
  out.push(`# ${NAME}`, "", `> ${HERO.role}. ${pitch}`, "");
  out.push(`Personal site of ${NAME} (also written Florian Braun). ${CONTACT.text}`, "");

  out.push("## About", "");
  for (const p of ABOUT.paragraphs) out.push(plain(p), "");
  out.push(`In his words: "${ABOUT.quote}"`, "");
  for (const p of ABOUT.principles) out.push(`- **${p.title}:** ${p.text}`);
  out.push("");

  out.push("## Right now", "");
  for (const n of NOW) out.push(`- **${n.title}** (${n.tag.toLowerCase()}): ${n.text}`);
  out.push("");

  out.push("## Flagship builds", "");
  for (const f of FLAGSHIPS) {
    out.push(`### ${f.title}`, "", f.text, "");
    out.push(f.stats.map((s) => `${s.value} ${s.label}`).join(" · "), "");
    for (const l of f.layers) out.push(`- **${l.title}:** ${l.text}`);
    out.push("", `[${f.link.label}](${f.link.href})`, "");
  }

  out.push("## Path", "");
  for (const p of PATH) out.push(`- **${p.when.replace(" →", " onward")}:** ${p.title}, ${p.org}. ${p.text}`);
  out.push("");

  out.push("## More work", "");
  for (const m of MATRIX) {
    const title = m.href ? `[${m.title}](${m.href})` : m.title;
    out.push(`- ${title} (${m.kicker}${m.year ? `, ${m.year}` : ""}): ${m.text}`);
  }
  out.push("");

  out.push("## Pages", "");
  for (const p of PAGES) out.push(`- [${p.title}](${SITE_URL}${p.path}): ${p.text}`);
  for (const g of GUIDES) out.push(`- [${g.title}](${g.href}): ${g.caption}.`);
  for (const q of QUICK_LINKS) out.push(`- [${q.label}](${q.href})`);
  out.push("");

  out.push("## Contact", "");
  out.push(`- Email: ${CONTACT.email}`);
  for (const l of CONTACT.links) out.push(`- ${l.label}: ${l.href}`);
  out.push("");
  return out.join("\n");
}

/** schema.org data for the home page: the site, and the person it is about. */
export function personJsonLd() {
  const live = PATH.filter((p) => p.live);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: NAME,
        inLanguage: "en",
        about: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profile`,
        url: `${SITE_URL}/`,
        name: `${NAME} — Portfolio`,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: NAME,
        alternateName: "Florian Braun",
        url: `${SITE_URL}/`,
        email: `mailto:${CONTACT.email}`,
        jobTitle: HERO.role,
        description: pitch,
        knowsLanguage: languages,
        worksFor: live.map((p) => ({ "@type": "Organization", name: p.org, roleName: p.title })),
        alumniOf: PATH.filter((p) => !p.live && !p.next && /Baccalaureate|Computer science/.test(p.title)).map((p) => ({
          "@type": "EducationalOrganization",
          name: p.org,
        })),
        sameAs: CONTACT.links.map((l) => l.href),
      },
    ],
  };
}
