import type { EngineFinding, FileScanResult, ScanSeverity, UrlStats } from "@/lib/scan-types";

const API = "https://www.virustotal.com/api/v3";
// The free VirusTotal public API is licensed for NON-COMMERCIAL use only
// (https://www.virustotal.com/gui/services-terms). LOOKSY relies on it as a
// free personal/hobby project — it must not be enabled for commercial traffic.

function key() {
  return process.env.VIRUSTOTAL_API_KEY ?? null;
}

class VtError extends Error {
  status?: number;
  constructor(msg: string, status?: number) {
    super(msg);
    this.status = status;
  }
}

const VT_REQ_TIMEOUT = 15000;

async function vf(path: string, init?: RequestInit) {
  const k = key();
  if (!k) throw new VtError("no key");
  const r = await fetch(`${API}${path}`, {
    ...init,
    headers: { "x-apikey": k, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(VT_REQ_TIMEOUT),
  });
  if (r.status === 429) throw new VtError("rate", 429);
  if (!r.ok) throw new VtError("fail", r.status);
  return r.json();
}

const BAD_CATEGORIES = new Set(["harmless", "undetected", "timeout", "confirmed-timeout"]);

function engineFindings(results: any): EngineFinding[] {
  if (!results || typeof results !== "object") return [];
  return Object.entries(results)
    .map(([engine, v]: [string, any]) => ({
      engine,
      category: typeof v?.category === "string" ? v.category : "unknown",
      result: typeof v?.result === "string" ? v.result : "",
    }))
    .filter((e) => e.result && !BAD_CATEGORIES.has(e.category))
    .sort((a, b) => a.engine.localeCompare(b.engine));
}

function statsFrom(attrs: any): UrlStats {
  const st = attrs?.last_analysis_stats ?? {};
  const res = attrs?.last_analysis_results ?? {};
  const mal = st.malicious ?? 0;
  const sus = st.suspicious ?? 0;
  const har = st.harmless ?? 0;
  const und = st.undetected ?? 0;
  const tmo = st.timeout ?? 0;
  const engines = engineFindings(res);
  const cats = [...new Set(engines.map((e) => e.category))].slice(0, 8);
  return {
    malicious: mal,
    suspicious: sus,
    harmless: har,
    undetected: und,
    timeout: tmo || undefined,
    totalEngines: mal + sus + har + und + tmo,
    engines: engines.length ? engines : undefined,
    ...(cats.length ? { categories: cats } : {}),
  } as UrlStats & { categories?: string[] };
}

function sev(st: UrlStats | undefined): ScanSeverity {
  if (!st) return "unknown";
  if (st.malicious > 0) return "malicious";
  if (st.suspicious > 0) return "suspicious";
  if (st.totalEngines > 0) return "clean";
  return "unknown";
}

function categoriesOf(st: UrlStats | undefined): string[] {
  return ((st as any)?.categories as string[] | undefined) ?? [];
}

export function urlId(url: string): string {
  return Buffer.from(url, "utf8")
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export interface VtUrlOutcome {
  status: "complete" | "pending" | "unavailable" | "error";
  message?: string;
  stats?: UrlStats;
  severity?: ScanSeverity;
  categories?: string[];
  extra?: Record<string, unknown>;
}

export async function scanUrlWithVirusTotal(url: string): Promise<VtUrlOutcome> {
  if (!key())
    return { status: "unavailable", message: "Threat intelligence is not configured on this deployment." };
  const id = urlId(url);
  try {
    // 1. Existing report?
    try {
      const ex = await vf(`/urls/${id}`);
      const st = statsFrom(ex?.data?.attributes);
      const extra = urlExtras(ex?.data?.attributes);
      return { status: "complete", stats: st, severity: sev(st), categories: categoriesOf(st), extra };
    } catch (e) {
      if ((e as VtError).status !== 404) throw e;
    }
    // 2. Submit for analysis — VT v3 expects form-encoded `url`, not JSON.
    //    The response carries an analysis id (u-<hash>-<ts>) that differs
    //    from the URL id; poll that analysis, not /urls/{id}.
    let analysisId: string | undefined;
    try {
      const up = await vtFetchRaw("/urls", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ url }).toString(),
      });
      if (!up.ok) {
        const info = await vtErrorInfo(up);
        if (up.status === 429)
          return { status: "unavailable", message: "Threat intelligence rate limit reached. Please wait a few minutes and try again." };
        if (up.status === 403 && /private/i.test(info.message ?? ""))
          return { status: "unavailable", message: "VirusTotal declined to scan this URL — it resolves to a private or reserved address." };
        if (up.status === 401 || up.status === 403)
          return { status: "unavailable", message: "Threat intelligence credentials are invalid on this deployment." };
        return { status: "error", message: `VirusTotal rejected this URL for analysis (${info.code ?? up.status}).` };
      }
      const uj = await up.json();
      analysisId = typeof uj?.data?.id === "string" ? uj.data.id : undefined;
    } catch (e) {
      const s = (e as VtError).status;
      if (s === 429)
        return { status: "unavailable", message: "Threat intelligence rate limit reached. Please wait a few minutes and try again." };
      if (s === 401 || s === 403)
        return { status: "unavailable", message: "Threat intelligence credentials are invalid on this deployment." };
      const name = e instanceof Error ? e.name : "";
      if (name === "TimeoutError" || name === "AbortError" || e instanceof TypeError)
        return { status: "unavailable", message: "LOOKSY could not reach the threat-intelligence provider. Please try again later." };
      return { status: "error", message: "VirusTotal submission failed. Please try again later." };
    }
    // 3. Poll the analysis until engines finish.
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2500));
      try {
        const a = await vf(`/analyses/${analysisId ?? id}`);
        const at = a?.data?.attributes;
        if (at?.status === "completed" && at.stats) {
          const st = statsFrom({ last_analysis_stats: at.stats, last_analysis_results: at.results ?? {} });
          // Pull the URL object for the richest metadata once available.
          let extra: Record<string, unknown> | undefined;
          try {
            const u = await vf(`/urls/${id}`);
            extra = urlExtras(u?.data?.attributes);
          } catch { /* metadata is best-effort */ }
          return { status: "complete", stats: st, severity: sev(st), categories: categoriesOf(st), extra };
        }
        if (at?.status === "failed")
          return { status: "error", message: "VirusTotal analysis failed. Please try again later." };
      } catch {
        /* keep polling */
      }
      // The URL object can also carry stats once engines finish
      try {
        const u = await vf(`/urls/${id}`);
        const attrs = u?.data?.attributes;
        if (attrs?.last_analysis_stats) {
          const st = statsFrom(attrs);
          return { status: "complete", stats: st, severity: sev(st), categories: categoriesOf(st), extra: urlExtras(attrs) };
        }
      } catch {
        /* not ready */
      }
    }
    return {
      status: "pending",
      message: "VirusTotal is still analysing this URL. Try again in a minute for full results.",
    };
  } catch (e) {
    const s = (e as VtError).status;
    if (s === 429)
      return { status: "unavailable", message: "Threat intelligence rate limit reached. Please wait a few minutes and try again." };
    if (s === 401 || s === 403)
      return { status: "unavailable", message: "Threat intelligence credentials are invalid on this deployment." };
    return { status: "error", message: "Threat intelligence lookup failed. Please try again later." };
  }
}

/** Existing-report-only URL lookup — never submits a new analysis. Used for
    secondary URLs (e.g. links inside emails) where a full scan is too slow. */
export async function lookupUrlReport(url: string): Promise<VtUrlOutcome> {
  if (!key())
    return { status: "unavailable", message: "Threat intelligence is not configured on this deployment." };
  const id = urlId(url);
  try {
    const ex = await vf(`/urls/${id}`);
    const attrs = ex?.data?.attributes;
    const st = statsFrom(attrs);
    return {
      status: "complete",
      stats: st,
      severity: sev(st),
      categories: categoriesOf(st),
      extra: urlExtras(attrs),
    };
  } catch (e) {
    const s = (e as VtError).status;
    if (s === 404)
      return { status: "unavailable", message: "No existing VirusTotal report for this URL." };
    if (s === 429)
      return { status: "unavailable", message: "Threat intelligence rate limit reached." };
    return { status: "error", message: "Threat intelligence lookup failed." };
  }
}

export interface VtDomainIntel {
  reputation?: number;
  categories?: string[];
  asn?: string;
  country?: string;
}

/** VirusTotal domain object — reputation + categorisation when available. */
export async function lookupDomainVt(domain: string): Promise<VtDomainIntel | null> {
  if (!key()) return null;
  try {
    const j = await vf(`/domains/${encodeURIComponent(domain)}`);
    const a = j?.data?.attributes;
    if (!a) return null;
    const out: VtDomainIntel = {};
    if (typeof a.reputation === "number") out.reputation = a.reputation;
    const cats = a.categories;
    if (cats && typeof cats === "object") {
      const names = [...new Set(Object.values(cats).flat().filter((v): v is string => typeof v === "string"))].slice(0, 8);
      if (names.length) out.categories = names;
    }
    // Resolutions carried on the domain object expose ASN/geo hints.
    const res = Array.isArray(a.resolutions) ? a.resolutions[0] : null;
    if (res?.asn) out.asn = String(res.asn);
    if (typeof a.country === "string") out.country = a.country;
    if (a.last_dns_records && Array.isArray(a.last_dns_records.a) && a.last_dns_records.a.length)
      (out as any).aRecords = a.last_dns_records.a.slice(0, 4);
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

export interface VtIpIntel {
  reputation?: number;
  country?: string;
  asOwner?: string;
  network?: string;
}

/** VirusTotal IP object — reputation, geo and ASN owner when available. */
export async function lookupIpVt(ip: string): Promise<VtIpIntel | null> {
  if (!key()) return null;
  try {
    const j = await vf(`/ip_addresses/${encodeURIComponent(ip)}`);
    const a = j?.data?.attributes;
    if (!a) return null;
    const out: VtIpIntel = {};
    if (typeof a.reputation === "number") out.reputation = a.reputation;
    if (typeof a.country === "string") out.country = a.country;
    if (typeof a.as_owner === "string") out.asOwner = a.as_owner;
    if (typeof a.network === "string") out.network = a.network;
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

function urlExtras(attrs: any): Record<string, unknown> | undefined {
  if (!attrs) return undefined;
  const out: Record<string, unknown> = {};
  if (attrs.last_final_url) out.finalUrl = attrs.last_final_url;
  if (typeof attrs.last_http_response_code === "number") out.httpStatus = attrs.last_http_response_code;
  if (attrs.reputation != null) out.reputation = attrs.reputation;
  if (attrs.times_seen != null) out.timesSeen = attrs.times_seen;
  if (attrs.first_seen) out.firstSeen = attrs.first_seen;
  if (attrs.title) out.title = attrs.title;
  const vtCats = attrs.categories;
  if (vtCats && typeof vtCats === "object") {
    const names = Object.values(vtCats).filter((v): v is string => typeof v === "string");
    if (names.length) out.vtCategories = [...new Set(names)].slice(0, 8);
  }
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------------------
// File scans (hash lookup → optional upload → analysis poll)
// ---------------------------------------------------------------------------

export const VT_MAX_FILE_BYTES = 32 * 1024 * 1024; // VirusTotal community upload limit

/** Machine-readable failure categories — surfaced in the API response for
    diagnostics and logged server-side; never exposed as secrets. */
export type VtFileFailure =
  | "auth"        // 401/403 — bad key or forbidden
  | "quota"       // provider quota/daily limit exhausted
  | "rate"        // 429 rate limit
  | "provider"    // 5xx upstream error
  | "network"     // DNS/TLS/connection failure
  | "timeout"     // request exceeded VT_REQ_TIMEOUT
  | "bad_response"// 200 but unparseable/unexpected body
  | "rejected"    // VT refused the file itself (400/413/415)
  | "unknown";

const FILE_FAIL_MESSAGE: Record<VtFileFailure, string> = {
  auth: "The threat-intelligence provider rejected this service's credentials — the file remains unverified.",
  quota: "The threat-intelligence provider's quota for this deployment has been exhausted — please try again later.",
  rate: "Threat intelligence rate limit reached. Please wait a few minutes.",
  provider: "The threat-intelligence provider returned a server error — please try again later.",
  network: "LOOKSY could not reach the threat-intelligence provider — please try again later.",
  timeout: "The threat-intelligence provider did not respond in time — please try again later.",
  bad_response: "The threat-intelligence provider returned an unreadable response — please try again later.",
  rejected: "VirusTotal rejected this file (unsupported type, too large, or invalid content).",
  unknown: "Threat intelligence lookup failed. Please try again later.",
};

async function vtFetchRaw(path: string, init?: RequestInit) {
  const k = key();
  if (!k) throw new VtError("no key");
  const r = await fetch(`${API}${path}`, {
    ...init,
    headers: { "x-apikey": k, ...(init?.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(VT_REQ_TIMEOUT),
  });
  return r;
}

/** Pull VT's structured error ({error:{code,message}}) out of a failed
    response. Body is consumed here — callers must not re-read it. */
async function vtErrorInfo(r: Response): Promise<{ code?: string; message?: string }> {
  try {
    const j = await r.json();
    return { code: j?.error?.code, message: j?.error?.message };
  } catch {
    return {};
  }
}

function classifyVtHttp(status: number, info: { code?: string; message?: string }): VtFileFailure {
  const hay = `${info.code ?? ""} ${info.message ?? ""}`.toLowerCase();
  if (status === 401) return "auth";
  if (status === 403) return /quota|limit|exceeded|daily/.test(hay) ? "quota" : "auth";
  if (status === 429) return "rate";
  if (status === 400 || status === 413 || status === 415) return "rejected";
  if (status >= 500) return "provider";
  return "unknown";
}

function classifyVtThrow(e: unknown): VtFileFailure {
  const name = e instanceof Error ? e.name : "";
  if (name === "TimeoutError" || name === "AbortError") return "timeout";
  // undici surfaces DNS/socket/TLS failures as TypeError("fetch failed").
  if (e instanceof TypeError) return "network";
  return "unknown";
}

function logVtFailure(op: string, hash: string, failure: VtFileFailure, detail: Record<string, unknown>) {
  // Server-side diagnostics only — the API key is never logged.
  console.warn(`[scan/file] VirusTotal ${op} failed for ${hash.slice(0, 12)}…`, { failure, ...detail });
}

function fileFail(
  base: Partial<FileScanResult>,
  failure: VtFileFailure
): FileScanResult {
  const status: FileScanResult["status"] =
    failure === "auth" || failure === "quota" || failure === "rate" ||
    failure === "provider" || failure === "network" || failure === "timeout"
      ? "unavailable"
      : "error";
  return {
    ...base,
    status,
    failureKind: failure,
    message: FILE_FAIL_MESSAGE[failure],
  } as FileScanResult;
}

function fileOutcome(
  base: Partial<FileScanResult>,
  attrs: any,
  statusOverride?: FileScanResult["status"]
): FileScanResult {
  const st = statsFrom(attrs);
  const out: FileScanResult = {
    ...base,
    filename: base.filename ?? "",
    sha256: base.sha256 ?? "",
    status: statusOverride ?? "complete",
    stats: st,
    severity: sev(st),
    provider: "VirusTotal",
    scannedAt: new Date().toISOString(),
  };
  const meta: NonNullable<FileScanResult["meta"]> = {};
  if (attrs.md5) meta.md5 = attrs.md5;
  if (attrs.sha1) meta.sha1 = attrs.sha1;
  if (attrs.type_description) meta.typeDescription = attrs.type_description;
  if (attrs.meaningful_name) meta.meaningfulName = attrs.meaningful_name;
  if (Array.isArray(attrs.names) && attrs.names.length) meta.names = attrs.names.slice(0, 5);
  if (attrs.magic) meta.magic = attrs.magic;
  if (typeof attrs.times_submitted === "number") meta.timesSubmitted = attrs.times_submitted;
  if (typeof attrs.last_analysis_date === "number") meta.lastAnalysisDate = attrs.last_analysis_date;
  if (typeof attrs.reputation === "number") meta.reputation = attrs.reputation;
  if (Object.keys(meta).length) out.meta = meta;
  return out;
}

/** Look up an existing VirusTotal report for a SHA-256 hash. */
export async function lookupFileHash(
  sha256: string,
  base: Partial<FileScanResult>
): Promise<FileScanResult> {
  if (!key())
    return {
      ...base,
      status: "unavailable",
      message: "Threat intelligence is not configured on this deployment.",
    } as FileScanResult;
  try {
    const r = await vtFetchRaw(`/files/${sha256.toLowerCase()}`);
    if (r.status === 404) {
      return {
        ...base,
        status: "needs_upload",
        reportExists: false,
        message: "No existing VirusTotal report for this file. Upload is required to analyse it.",
      } as FileScanResult;
    }
    if (!r.ok) {
      const info = await vtErrorInfo(r);
      const failure = classifyVtHttp(r.status, info);
      logVtFailure("hash lookup", sha256, failure, { httpStatus: r.status, code: info.code, vtMessage: info.message });
      return fileFail(base, failure);
    }
    let j: any;
    try {
      j = await r.json();
    } catch {
      logVtFailure("hash lookup", sha256, "bad_response", { httpStatus: r.status });
      return fileFail(base, "bad_response");
    }
    const attrs = j?.data?.attributes;
    // VT knows the hash but engines haven't finished — not a verdict yet.
    if (!attrs?.last_analysis_stats) {
      return {
        ...base,
        status: "pending",
        reportExists: true,
        message: "VirusTotal has this file but analysis is still in progress. Check again shortly.",
      } as FileScanResult;
    }
    // A stats object with zero engines means analysis was queued but no
    // engine has reported — still pending, not a verdict.
    if (!statsFrom(attrs).totalEngines) {
      return {
        ...base,
        status: "pending",
        reportExists: true,
        message: "VirusTotal has this file but engine analysis has not produced results yet. Check again shortly.",
      } as FileScanResult;
    }
    return fileOutcome({ ...base, reportExists: true }, attrs);
  } catch (e) {
    const failure = classifyVtThrow(e);
    logVtFailure("hash lookup", sha256, failure, { error: e instanceof Error ? e.message : String(e) });
    return fileFail(base, failure);
  }
}

/** Upload a file to VirusTotal and poll until the analysis completes. */
export async function uploadAndScanFile(
  file: Blob,
  filename: string,
  base: Partial<FileScanResult>
): Promise<FileScanResult> {
  if (!key())
    return { ...base, status: "unavailable", message: "Threat intelligence is not configured on this deployment." } as FileScanResult;
  try {
    const fd = new FormData();
    fd.append("file", file, filename || "upload.bin");
    const up = await vtFetchRaw("/files", { method: "POST", body: fd });
    if (!up.ok) {
      const info = await vtErrorInfo(up);
      const failure = classifyVtHttp(up.status, info);
      logVtFailure("upload", base.sha256 ?? filename, failure, { httpStatus: up.status, code: info.code, vtMessage: info.message });
      if (failure === "rejected")
        return fileFail(base, "rejected");
      return fileFail(base, failure);
    }
    let uj: any;
    try {
      uj = await up.json();
    } catch {
      logVtFailure("upload", base.sha256 ?? filename, "bad_response", { httpStatus: up.status });
      return fileFail(base, "bad_response");
    }
    const analysisId = uj?.data?.id as string | undefined;
    if (!analysisId) {
      logVtFailure("upload", base.sha256 ?? filename, "bad_response", { httpStatus: up.status, reason: "no analysis id" });
      return fileFail(base, "bad_response");
    }

    // Poll the analysis job. VT file analysis routinely takes 1–5 minutes,
    // longer than one serverless invocation — poll here for a bounded window,
    // then hand a "pending" result to the client, which keeps checking the
    // file report automatically (hash lookup only, never a second upload).
    const deadline = Date.now() + 40000;
    let interval = 3000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, interval));
      try {
        // Raw fetch (not vf) so a 429's Retry-After header is visible.
        const r = await vtFetchRaw(`/analyses/${analysisId}`);
        if (r.status === 429) {
          const ra = Number(r.headers.get("retry-after"));
          interval = Math.min(Math.max(ra > 0 ? ra * 1000 : 8000, 4000), 20000);
          continue;
        }
        if (!r.ok) {
          interval = Math.min(interval + 2000, 10000);
          continue;
        }
        interval = 3000;
        const a = await r.json();
        const at = a?.data?.attributes;
        if (at?.status === "completed") {
          // Prefer the canonical file object — it carries last_analysis_stats
          // plus the richest metadata (names, type, magic, reputation).
          const sha = String(base.sha256 ?? "").toLowerCase();
          if (/^[a-f0-9]{64}$/.test(sha)) {
            try {
              const fr = await vtFetchRaw(`/files/${sha}`);
              if (fr.ok) {
                const fj = await fr.json();
                const fattrs = fj?.data?.attributes;
                if (statsFrom(fattrs).totalEngines)
                  return fileOutcome({ ...base, uploaded: true, reportExists: true }, fattrs);
              }
            } catch {
              /* fall through to the analysis stats below */
            }
          }
          if (at.stats) {
            const st = statsFrom({ last_analysis_stats: at.stats, last_analysis_results: at.results ?? {} });
            const out = fileOutcome({ ...base, uploaded: true, reportExists: true }, at, "complete");
            out.stats = st;
            out.severity = sev(st);
            return out;
          }
        }
        if (at?.status === "failed")
          return fileFail(base, "provider");
      } catch {
        interval = Math.min(interval + 2000, 10000); /* transient — keep polling */
      }
    }
    return {
      ...base,
      status: "pending",
      uploaded: true,
      message: "VirusTotal accepted this file and is still analysing it. The report will appear automatically — there is no need to upload it again.",
    } as FileScanResult;
  } catch (e) {
    const failure = classifyVtThrow(e);
    logVtFailure("upload", base.sha256 ?? filename, failure, { error: e instanceof Error ? e.message : String(e) });
    return fileFail(base, failure);
  }
}
