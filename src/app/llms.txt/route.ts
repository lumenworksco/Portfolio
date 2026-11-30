import { llmsTxt } from "@/lib/siteSummary";

// /llms.txt: the whole site as plain Markdown for AI assistants and crawlers
// (https://llmstxt.org). Written once at build time from src/data/home.ts.
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
