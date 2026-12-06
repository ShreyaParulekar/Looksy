import { listPublishedArticles } from "@/lib/insights/store";
import { renderListingPage } from "@/lib/insights/render";

export const dynamic = "force-dynamic";

const HTML_HEADERS = { "content-type": "text/html; charset=utf-8" } as const;

/** /security-insights — latest 30 approved articles, rendered into the Framer shell. */
export async function GET() {
  try {
    const articles = await listPublishedArticles(30);
    return new Response(renderListingPage(articles), { headers: HTML_HEADERS });
  } catch (err) {
    console.error("security-insights listing failed:", err);
    return new Response("Security Insights is temporarily unavailable.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
}
