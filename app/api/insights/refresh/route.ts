import { NextRequest, NextResponse } from "next/server";
import { runRefresh } from "@/lib/insights/refresh";

export const maxDuration = 120;

/**
 * Scheduled insights refresh — invoked weekly on Mondays at 00:00 UTC
 * (05:30 IST) by Vercel Cron (see vercel.json). Vercel Cron sends
 * `Authorization: Bearer $CRON_SECRET`; we require it when configured.
 *
 * Manual trigger (local/dev):
 *   curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/insights/refresh
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "not_configured", message: "CRON_SECRET is not set; scheduled refresh is disabled." },
      { status: 503 }
    );
  }

  try {
    const result = await runRefresh();
    return NextResponse.json(result, { status: result.ok ? 200 : result.error === "not_configured" ? 503 : 502 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: "refresh_failed", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
