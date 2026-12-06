import { NextRequest, NextResponse } from "next/server";
import { getFeedState } from "@/lib/insights/refresh";

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category") ?? undefined;
  try {
    const { articles, meta, categories, configured } = await getFeedState();
    const filtered = category
      ? articles.filter((a) => a.category === category)
      : articles;
    return NextResponse.json({
      configured,
      articles: filtered,
      meta,
      categories,
      count: filtered.length,
    });
  } catch {
    return NextResponse.json(
      { error: "feed_error", message: "Could not load insights feed." },
      { status: 500 }
    );
  }
}
