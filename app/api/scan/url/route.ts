import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getCachedUrlScan, setCachedUrlScan } from "@/lib/scan-cache";
import { analyzeUrl } from "@/lib/intel";
import { normalizeUrl } from "@/lib/scan-utils";
import type { ScanSeverity, UrlScanResult } from "@/lib/scan-types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch {
    return NextResponse.json({ error: "Analysis failed unexpectedly — please try again." }, { status: 500 });
  }
}

async function handle(request: Request) {
  if (!rateLimit(`url:${clientKey(request)}`, 10, 60000))
    return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const raw = typeof body?.url === "string" ? body.url : "";
  if (!raw.trim()) return NextResponse.json({ error: "A URL is required." }, { status: 400 });
  if (raw.length > 4096) return NextResponse.json({ error: "URL too long." }, { status: 400 });

  // Reuse a cached engine outcome when fresh — domain/DNS/RDAP/TLS intel is
  // always fetched live so it stays current.
  const preNormalized = normalizeUrl(raw);
  const cached = preNormalized ? await getCachedUrlScan(preNormalized) : null;
  const vtOverride = cached
    ? { status: "complete" as const, stats: cached.stats, severity: cached.severity, categories: cached.categories }
    : undefined;

  const a = await analyzeUrl(raw, { full: true, vt: vtOverride });
  if (!a)
    return NextResponse.json(
      { error: "Enter a valid web address, e.g. example.com or https://example.com/page. Only http:// and https:// URLs are supported." },
      { status: 400 }
    );

  // Evidence-based verdict: VirusTotal engines are the primary signal.
  // Structural red flags can raise a clean/unknown result to SUSPICIOUS —
  // never to MALICIOUS without an actual detection.
  let severity: ScanSeverity | undefined = a.vt.severity;
  const crit = a.intel.indicators.filter((i) => i.severity === "critical");
  const warn = a.intel.indicators.filter((i) => i.severity === "warning");
  if (a.vt.status === "complete" && severity === "clean" && (crit.length || warn.length >= 3))
    severity = "suspicious";
  if ((a.vt.status === "unavailable" || a.vt.status === "error") && (crit.length || warn.length >= 2))
    severity = "unknown"; // structure alone never proves anything

  const r: UrlScanResult = {
    url: a.normalized,
    normalizedUrl: a.normalized,
    meta: a.meta,
    status: a.vt.status,
    message: a.vt.message,
    stats: a.vt.stats,
    severity,
    categories: a.vt.categories,
    scannedAt: new Date().toISOString(),
    provider: "VirusTotal + DNS/RDAP/TLS",
    ...(a.vt.extra ? { extra: a.vt.extra } : {}),
    intel: a.intel,
  };

  await setCachedUrlScan(r);
  return NextResponse.json(r);
}
