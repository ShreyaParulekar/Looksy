import { getPublishedBySlug, listPublishedArticles } from "@/lib/insights/store";
import { renderArticlePage, renderNotFoundPage } from "@/lib/insights/render";

export const dynamic = "force-dynamic";

const HTML_HEADERS = { "content-type": "text/html; charset=utf-8" } as const;

/** /security-insights/<slug> — one approved article, rendered into the Framer shell. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(slug)) {
    return new Response(renderNotFoundPage(), { status: 404, headers: HTML_HEADERS });
  }
  try {
    const [article, all] = await Promise.all([
      getPublishedBySlug(slug),
      listPublishedArticles(30),
    ]);
    if (!article) {
      return new Response(renderNotFoundPage(), { status: 404, headers: HTML_HEADERS });
    }
    return new Response(renderArticlePage(article, all), { headers: HTML_HEADERS });
  } catch (err) {
    console.error(`security-insights article ${slug} failed:`, err);
    return new Response("This article is temporarily unavailable.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
}
