import { promises as dns } from "dns";
import tls from "tls";
import { normalizeUrl, resolveHostIps, urlMeta, rootDomainOf } from "@/lib/scan-utils";
import {
  scanUrlWithVirusTotal,
  lookupUrlReport,
  lookupDomainVt,
  lookupIpVt,
  type VtUrlOutcome,
} from "@/lib/virustotal";
import type {
  DomainIntel,
  EmailAddressIntel,
  ExtractedLink,
  TlsInfo,
  UrlIndicator,
  UrlIntel,
  UrlMeta,
} from "@/lib/scan-types";

// ---------------------------------------------------------------------------
// Shared investigation utilities. Every check is evidence-labelled: a finding
// is only produced when a real source returned data. Failures land in
// `unavailable` lists — never silently omitted, never fabricated.
// ---------------------------------------------------------------------------

export const BRANDS = [
  "paypal", "microsoft", "google", "apple", "icloud", "amazon", "netflix", "facebook", "instagram",
  "whatsapp", "linkedin", "dropbox", "dhl", "fedex", "irs", "hmrc", "binance", "coinbase",
  "metamask", "ledger", "trezor", "irctc", "sbi", "hdfc", "icici", "axis", "kotak", "paytm",
  "phonepe", "gpay", "bhim", "norton", "mcafee", "kaspersky", "steam", "epicgames", "adobe",
  "instagram", "telegram", "snapchat", "spotify", "netflix", "yahoo", "aol",
];

const FREE_MAIL = /@(gmail|googlemail|yahoo|outlook|hotmail|live|msn|proton|protonmail|aol|icloud|me|mac|rediff|gmx|zoho|yandex|mail|inbox|fastmail|tutanota)\./i;

const DISPOSABLE = new Set([
  "mailinator.com", "tempmail.com", "temp-mail.org", "10minutemail.com", "10minutemail.net",
  "guerrillamail.com", "guerrillamail.net", "guerrillamail.org", "yopmail.com", "yopmail.fr",
  "trashmail.com", "trashmail.net", "sharklasers.com", "getnada.com", "mohmal.com",
  "temp-mail.io", "tempmailo.com", "fakeinbox.com", "dispostable.com", "maildrop.cc",
  "throwawaymail.com", "mailnesia.com", "mintemail.com", "mytemp.email", "tempinbox.com",
  "emailondeck.com", "moakt.com", "mailcatch.com", "getairmail.com", "tmpmail.org",
  "burnermail.io", "inboxkitten.com", "mailpoof.com", "spamgourmet.com",
]);

const URL_SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
  "rb.gy", "shorturl.at", "rebrand.ly", "tiny.cc", "s.id", "lnkd.in", "bitly.com",
  "tiny.one", "short.io", "cutt.us", "adf.ly", "bitly.ws", "mcaf.ee",
]);

const HIGH_RISK_TLD = /\.(tk|ml|ga|cf|gq|top|xyz|buzz|click|link|live|loan|work|date|review|party|trade|gdn|men|rest|cam|quest|download|stream|support|country|kim|space|website|press|icu|cyou|sbs|monster|bond|cfd|lol|mom|pics|autos)\b/i;

const CRED_PATH = /\/(login|log-in|signin|sign-in|verify|verification|confirm|account|update|secure|security|billing|payment|wallet|recover|reset|unlock|validate|authenticate|auth|suspend|kyc|otp)/i;
const PAY_PATH = /\/(pay|payment|checkout|invoice|billing|donate|transfer|wire|crypto|wallet)/i;
const SUSPICIOUS_QUERY = /([?&](redirect|redirect_uri|return|return_url|returnurl|next|continue|dest|destination|target|to|url|u|goto|forward|callback|redir|r)=)/i;
const TRACKING_PARAMS = /([?&](utm_|fbclid|gclid|msclkid))/i;

const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^[0-9a-f:]+$/i;

export function isIpLiteral(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, "");
  return IPV4_RE.test(h) || (h.includes(":") && IPV6_RE.test(h));
}

/** RFC1918 / loopback / link-local / CGNAT — never probe these. */
export function isPrivateIp(ip: string): boolean {
  if (IPV6_RE.test(ip) && ip.includes(":")) {
    const n = ip.toLowerCase();
    return n === "::1" || n.startsWith("fe80:") || n.startsWith("fc") || n.startsWith("fd") || n.startsWith("::ffff:");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((x) => isNaN(x) || x > 255)) return false;
  return (
    p[0] === 10 ||
    p[0] === 127 ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    p[0] === 0
  );
}

// --- URL structure flags (shared with email link analysis) -------------------

export function urlFlags(u: URL): string[] {
  const f: string[] = [];
  if (u.protocol !== "https:") f.push("insecure-http");
  const hn = u.hostname.toLowerCase();
  if (URL_SHORTENERS.has(hn.replace(/^www\./, ""))) f.push("url-shortener");
  if (isIpLiteral(hn)) f.push("ip-literal");
  if (HIGH_RISK_TLD.test(hn)) f.push("high-risk-tld");
  if (/[^\x00-\x7F]/.test(hn) || hn.startsWith("xn--")) f.push("idn-or-punycode");
  if (u.username || u.password) f.push("embedded-credentials");
  if ((u.port && u.port !== "80" && u.port !== "443") || (u.protocol === "https:" && u.port === "80") || (u.protocol === "http:" && u.port === "443"))
    f.push("unusual-port");
  if (u.hostname.split(".").length > 5) f.push("deep-subdomain");
  if ((hn.match(/-/g) || []).length >= 3) f.push("hyphen-heavy-domain");
  const compact = hn.replace(/[^a-z0-9]/g, "");
  for (const b of BRANDS) {
    const bare = b.replace(/[^a-z]/g, "");
    if (compact.includes(bare) && hn !== bare && !hn.endsWith("." + bare) && !hn.startsWith(bare + ".")) {
      f.push("brand-name-in-domain");
      break;
    }
  }
  return f;
}

/** Structural phishing indicators derived from the URL itself — evidence is
    the URL structure, labelled as such. Never sufficient alone for MALICIOUS. */
export function structuralIndicators(u: URL, meta: UrlMeta): UrlIndicator[] {
  const out: UrlIndicator[] = [];
  const hn = u.hostname.toLowerCase();
  const flags = urlFlags(u);
  const flagset = new Set(flags);
  const src = "URL structure";

  if (flagset.has("embedded-credentials"))
    out.push({ label: "Credentials embedded in URL", detail: `The URL contains a username/password component (${u.username ? u.username + "@" : ""}…) — legitimate sites almost never do this.`, severity: "critical", source: src, why: "Credential-in-URL is a classic phishing lure that pre-fills fake login forms.", action: "Do not enter credentials; navigate to the real site directly." });
  if (flagset.has("ip-literal"))
    out.push({ label: "IP-address destination", detail: `The host is a raw IP address (${hn}) rather than a domain name.`, severity: "warning", source: src, why: "Legitimate services use named domains; IP literals bypass domain reputation and are harder to verify.", action: "Verify what service this IP belongs to before trusting it." });
  if (meta.isIdn || flagset.has("idn-or-punycode"))
    out.push({ label: "Internationalised / punycode domain", detail: `Hostname "${hn}" uses punycode or non-ASCII characters — visually confusable characters are a common homoglyph attack.`, severity: "warning", source: src, why: "IDN homoglyphs let attackers register domains that look like trusted brands.", action: "Compare the domain letter-by-letter with the official one." });
  if (flagset.has("url-shortener"))
    out.push({ label: "URL shortener", detail: "The link uses a URL-shortening service, which hides the real destination.", severity: "warning", source: src, why: "Shorteners are abused to disguise phishing destinations.", action: "Expand or scan the destination before clicking." });
  if (flagset.has("high-risk-tld"))
    out.push({ label: "High-abuse TLD", detail: `The domain ends in a TLD (.${hn.split(".").pop()}) frequently associated with throwaway phishing infrastructure.`, severity: "info", source: src, why: "Cheap, anonymous TLDs are popular for short-lived scam domains — not proof of malice on their own." });
  if (flagset.has("unusual-port"))
    out.push({ label: "Unusual port", detail: `The URL uses port ${u.port} — legitimate sites overwhelmingly use 80/443.`, severity: "warning", source: src, why: "Non-standard ports can indicate makeshift phishing infrastructure." });
  if (flagset.has("brand-name-in-domain")) {
    const compact = hn.replace(/[^a-z0-9]/g, "");
    const brand = BRANDS.find((b) => compact.includes(b.replace(/[^a-z]/g, ""))) ?? "a known brand";
    out.push({ label: "Brand name inside unrelated domain", detail: `The hostname contains "${brand}" but is not that brand's domain (${hn}).`, severity: "warning", source: src, why: "Scammers register lookalike domains containing trusted brand names.", action: "Reach the organisation through its official website, not this link." });
  }
  if (flagset.has("deep-subdomain"))
    out.push({ label: "Deep subdomain chain", detail: `Hostname has ${hn.split(".").length} labels — unusually deep nesting.`, severity: "info", source: src, why: "Attackers bury the real domain inside many subdomain levels to look legitimate at a glance." });
  if (flagset.has("hyphen-heavy-domain"))
    out.push({ label: "Hyphen-heavy domain", detail: "The hostname contains 3+ hyphens — a pattern common in lookalike registrations.", severity: "info", source: src });
  if (u.protocol === "http:")
    out.push({ label: "Unencrypted HTTP", detail: "The page is served over plain HTTP with no encryption.", severity: "info", source: src, why: "HTTP pages can be intercepted or modified; legitimate login/payment pages use HTTPS." });
  if (CRED_PATH.test(u.pathname))
    out.push({ label: "Credential/payment path", detail: `The path "${u.pathname.slice(0, 80)}" resembles a login, verification or payment page.`, severity: "info", source: src, why: "Phishing pages imitate these paths — the path alone is not evidence of malice." });
  if (PAY_PATH.test(u.pathname))
    out.push({ label: "Payment-related path", detail: `The path "${u.pathname.slice(0, 80)}" resembles a payment or billing page.`, severity: "info", source: src });
  if (SUSPICIOUS_QUERY.test(u.search))
    out.push({ label: "Redirect-style query parameter", detail: `The query string contains a redirect parameter (${(u.search.match(SUSPICIOUS_QUERY)?.[1] ?? "").slice(1)}) — a common open-redirect/phishing pattern.`, severity: "warning", source: src, why: "Parameters like ?redirect= or ?url= are used to bounce victims to malicious pages after a trusted-looking first hop." });
  if (TRACKING_PARAMS.test(u.search))
    out.push({ label: "Tracking parameters", detail: "The URL carries marketing/tracking parameters (utm_*, fbclid, gclid…).", severity: "info", source: src });
  if (meta.subdomain && meta.rootDomain) {
    const sub = meta.subdomain.toLowerCase();
    const rootCompact = meta.rootDomain.replace(/[^a-z0-9]/g, "");
    if (sub.split(".").length > 1)
      out.push({ label: "Nested subdomain", detail: `Subdomain "${meta.subdomain}" adds multiple levels before ${meta.rootDomain}.`, severity: "info", source: src });
    if (rootCompact.length <= 4 && meta.hostname !== meta.rootDomain)
      out.push({ label: "Very short root domain", detail: `Root domain "${meta.rootDomain}" is extremely short — often used for throwaway domains.`, severity: "info", source: src });
  }
  return out;
}

// --- DNS intelligence --------------------------------------------------------

/** DNS lookup that distinguishes "no such records" (ENODATA/ENOTFOUND → ok
    with an empty list) from real failures — reports never claim absence when
    the lookup itself broke. */
async function dnsTry(p: Promise<unknown>): Promise<{ ok: boolean; v: any }> {
  try {
    const v = await Promise.race([
      p,
      new Promise((_, rej) => setTimeout(() => rej(new Error("dns-timeout")), 3000)),
    ]);
    return { ok: true, v };
  } catch (e: any) {
    const code = e?.code || e?.message;
    if (code === "ENODATA" || code === "ENOTFOUND") return { ok: true, v: [] };
    return { ok: false, v: null };
  }
}

async function dnsIntel(domain: string): Promise<DomainIntel> {
  const d: DomainIntel = { domain, unavailable: [] };
  const [a, aaaa, mx, ns, cname, txt, dmarcTxt] = await Promise.all([
    dnsTry(dns.resolve4(domain)),
    dnsTry(dns.resolve6(domain)),
    dnsTry(dns.resolveMx(domain)),
    dnsTry(dns.resolveNs(domain)),
    dnsTry(dns.resolveCname(domain)),
    dnsTry(dns.resolveTxt(domain)),
    dnsTry(dns.resolveTxt(`_dmarc.${domain}`)),
  ]);
  if (a.ok && a.v.length) d.a = a.v.slice(0, 4);
  if (aaaa.ok && aaaa.v.length) d.aaaa = aaaa.v.slice(0, 4);
  if (mx.ok) d.mx = mx.v.sort((x: any, y: any) => x.priority - y.priority).slice(0, 4).map((m: any) => ({ exchange: m.exchange, priority: m.priority }));
  if (ns.ok && ns.v.length) d.ns = ns.v.slice(0, 4);
  if (cname.ok && cname.v.length) d.cname = cname.v.slice(0, 3);
  const allTxt = (txt.ok ? txt.v : []).map((chunks: string[]) => chunks.join(""));
  const spf = allTxt.find((t: string) => /^v=spf1/i.test(t.trim()));
  d.spf = spf ? spf.slice(0, 300) : null;
  const dm = (dmarcTxt.ok ? dmarcTxt.v : []).map((c: string[]) => c.join("")).find((t: string) => /v=DMARC1/i.test(t));
  d.dmarc = dm ? (/p=([a-z]+)/i.exec(dm)?.[1] ?? "present").toLowerCase() : null;
  if (!a.ok && !mx.ok && !ns.ok) d.unavailable!.push("dns");
  else if (!txt.ok || !dmarcTxt.ok) d.unavailable!.push("dns-txt");
  return d;
}

// --- RDAP registration data (rdap.org bootstrap, no key) ---------------------

async function rdapInfo(domain: string): Promise<DomainIntel["rdap"]> {
  try {
    const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "LOOKSY-SecurityScanner/1.0" },
      cache: "no-store",
    });
    if (!r.ok) return null;
    const j = await r.json();
    const out: NonNullable<DomainIntel["rdap"]> = {};
    const ents = Array.isArray(j.entities) ? j.entities : [];
    for (const e of ents) {
      const roles = Array.isArray(e.roles) ? e.roles : [];
      if (roles.includes("registrar")) {
        const vc = e.vcardArray?.[1];
        if (Array.isArray(vc)) {
          const fn = vc.find((v: any) => v?.[0] === "fn")?.[3];
          if (typeof fn === "string") out.registrar = fn;
        }
        if (!out.registrar && typeof e.handle === "string") out.registrar = e.handle;
        break;
      }
    }
    const ev = Array.isArray(j.events) ? j.events : [];
    const pick = (a: string) => ev.find((e: any) => e.eventAction === a)?.eventDate as string | undefined;
    out.registered = pick("registration");
    out.expires = pick("expiration") ?? pick("registry expiry");
    out.updated = pick("last changed") ?? pick("last update of RDAP database");
    if (Array.isArray(j.status) && j.status.length) out.statuses = j.status.slice(0, 4);
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

// --- TLS certificate check ----------------------------------------------------

export function tlsCheck(host: string, port = 443): Promise<TlsInfo> {
  const info: TlsInfo = { host, port };
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(info); } };
    try {
      const isIp = isIpLiteral(host);
      const sock = tls.connect({
        host,
        port,
        servername: isIp ? undefined : host,
        rejectUnauthorized: false,
        timeout: 5000,
      });
      sock.once("secureConnect", () => {
        try {
          const cert = sock.getPeerCertificate();
          info.protocol = sock.getProtocol() ?? undefined;
          if (cert && cert.subject) {
            const cn = cert.subject.CN;
            info.subject = Array.isArray(cn) ? cn[0] : cn ?? (Object.values(cert.subject).flat() as string[]).find((v) => typeof v === "string");
            const iss = cert.issuer ?? {};
            info.issuer = (iss.O as string) ?? (iss.CN as string) ?? (iss.OU as string);
            const vf = cert.valid_from ? new Date(cert.valid_from) : null;
            const vt = cert.valid_to ? new Date(cert.valid_to) : null;
            if (vf && !isNaN(vf.getTime())) info.validFrom = vf.toISOString().slice(0, 10);
            if (vt && !isNaN(vt.getTime())) {
              info.validTo = vt.toISOString().slice(0, 10);
              info.daysToExpiry = Math.round((vt.getTime() - Date.now()) / 86400000);
            }
            if (!isIp) {
              try {
                tls.checkServerIdentity(host, cert);
                info.hostnameMatch = true;
              } catch {
                info.hostnameMatch = false;
              }
            }
          }
        } catch { /* partial cert info is still useful */ }
        sock.end();
        fin();
      });
      sock.once("timeout", () => { info.error = "connection timed out"; sock.destroy(); fin(); });
      sock.once("error", (e: any) => { info.error = String(e?.code || e?.message || "connection failed"); fin(); });
    } catch (e: any) {
      info.error = String(e?.message || "tls failed");
      fin();
    }
  });
}

// --- Domain intelligence orchestrator ----------------------------------------

export async function domainIntel(domain: string): Promise<DomainIntel> {
  const [dnsr, rdap, vt] = await Promise.all([
    dnsIntel(domain),
    rdapInfo(domain),
    lookupDomainVt(domain),
  ]);
  dnsr.rdap = rdap;
  dnsr.vt = vt ?? null;
  if (!rdap) dnsr.unavailable!.push("rdap");
  if (!vt) dnsr.unavailable!.push("virustotal-domain");
  return dnsr;
}

// --- Full URL investigation ---------------------------------------------------

export interface UrlAnalysis {
  normalized: string;
  submitted: string;
  meta: UrlMeta;
  vt: VtUrlOutcome;
  intel: UrlIntel;
}

/**
 * Deep URL investigation. `full` submits the URL to VirusTotal and polls
 * (direct scans); `lookupOnly` only reads an existing VT
 * report (secondary links inside emails/text payloads).
 */
export async function analyzeUrl(
  input: string,
  opts: { full?: boolean; vt?: VtUrlOutcome } = {}
): Promise<UrlAnalysis | null> {
  const normalized = normalizeUrl(input);
  if (!normalized) return null;
  const u = new URL(normalized);
  const submitted = input.trim();
  const hostname = u.hostname;
  const ips = await resolveHostIps(hostname);
  const meta = urlMeta(submitted, normalized, ips);
  meta.isIdn = /[^\x00-\x7F]/.test(hostname) || hostname.startsWith("xn--") || undefined;

  const indicators = structuralIndicators(u, meta);

  // Domain-level checks run on the registrable root, not the full host.
  const domainName = meta.rootDomain ?? (isIpLiteral(hostname) ? undefined : hostname);
  const [dom, tls, ipIntel, vt] = await Promise.all([
    domainName && !isIpLiteral(domainName) ? domainIntel(domainName) : Promise.resolve(null),
    u.protocol === "https:" && hostname && !isPrivateIp(hostname)
      ? (ips ?? []).every((ip) => isPrivateIp(ip))
        ? Promise.resolve<TlsInfo>({ host: hostname, port: 443, error: "resolves to a private/internal address — not probed" })
        : tlsCheck(hostname)
      : Promise.resolve<TlsInfo | null>(null),
    Promise.all(
      (ips ?? []).slice(0, 2).map(async (ip) => {
        const v = await lookupIpVt(ip);
        return v ? { ip, ...v } : null;
      })
    ).then((r) => r.filter((x): x is NonNullable<typeof x> => !!x)),
    opts.vt ??
      (opts.full === false
        ? lookupUrlReport(normalized)
        : scanUrlWithVirusTotal(normalized)),
  ]);

  // Fold domain-level evidence into indicators.
  if (dom) {
    if (dom.vt?.reputation != null && dom.vt.reputation < 0)
      indicators.push({ label: "Negative domain reputation", detail: `VirusTotal community reputation for ${dom.domain} is ${dom.vt.reputation} (negative scores indicate reported abuse).`, severity: "warning", source: "VirusTotal domain", why: "Negative reputation means other users/scanners have reported this domain.", action: "Treat links to this domain with strong suspicion." });
    if (dom.vt?.categories?.length)
      indicators.push({ label: "Domain categorisation", detail: `VirusTotal categorises ${dom.domain} as: ${dom.vt.categories.join(", ")}.`, severity: "info", source: "VirusTotal domain" });
    const registered = dom.rdap?.registered;
    if (registered) {
      const ageDays = Math.floor((Date.now() - new Date(registered).getTime()) / 86400000);
      if (ageDays >= 0 && ageDays < 30)
        indicators.push({ label: "Very new domain", detail: `${dom.domain} was registered ${ageDays} day(s) ago (${registered.slice(0, 10)}).`, severity: "warning", source: "RDAP registration", why: "Phishing domains are typically days or weeks old.", action: "Newly registered domains deserve extra scrutiny." });
      else if (ageDays >= 0)
        indicators.push({ label: "Domain age", detail: `${dom.domain} registered ${registered.slice(0, 10)} (~${Math.floor(ageDays / 365)} year(s) old)${dom.rdap?.registrar ? ` via ${dom.rdap.registrar}` : ""}.`, severity: "info", source: "RDAP registration" });
    }
    if (dom.mx && dom.mx.length === 0)
      indicators.push({ label: "No mail servers", detail: `${dom.domain} publishes no MX records — it cannot receive email.`, severity: "info", source: "DNS MX" });
    if (dom.spf === null && dom.dmarc === null && domainName)
      indicators.push({ label: "No email-authentication DNS", detail: `${dom.domain} publishes neither an SPF nor a DMARC record.`, severity: "info", source: "DNS TXT", why: "Missing SPF/DMARC means the domain cannot authenticate its mail — common for throwaway domains, but also for many legitimate small sites.", action: "If this domain claims to send you email, treat unauthenticated mail with caution." });
  }
  if (tls) {
    if (tls.error)
      indicators.push({ label: "TLS check inconclusive", detail: `Could not complete a TLS handshake with ${tls.host}: ${tls.error}.`, severity: "info", source: "TLS probe" });
    else {
      if (tls.hostnameMatch === false)
        indicators.push({ label: "Certificate hostname mismatch", detail: `The TLS certificate served by ${tls.host} is not valid for that hostname.`, severity: "critical", source: "TLS certificate", why: "A mismatched certificate means the connection is not genuinely secured for this domain.", action: "Do not submit credentials or payment details." });
      if (tls.daysToExpiry != null && tls.daysToExpiry < 0)
        indicators.push({ label: "Expired TLS certificate", detail: `The certificate expired ${-tls.daysToExpiry} day(s) ago.`, severity: "warning", source: "TLS certificate" });
      else if (tls.daysToExpiry != null && tls.daysToExpiry < 14)
        indicators.push({ label: "TLS certificate expiring soon", detail: `The certificate expires in ${tls.daysToExpiry} day(s) (${tls.validTo}).`, severity: "info", source: "TLS certificate" });
      if (tls.hostnameMatch === true && (tls.daysToExpiry ?? 999) >= 0)
        indicators.push({ label: "TLS certificate valid", detail: `Valid HTTPS certificate${tls.issuer ? ` issued by ${tls.issuer}` : ""}, hostname match confirmed${tls.validTo ? `, expires ${tls.validTo}` : ""}.`, severity: "info", source: "TLS certificate" });
    }
  }
  for (const ip of ipIntel)
    if (ip.reputation != null && ip.reputation < 0)
      indicators.push({ label: "Negative IP reputation", detail: `${ip.ip} has VirusTotal reputation ${ip.reputation}${ip.asOwner ? ` (network: ${ip.asOwner})` : ""}.`, severity: "warning", source: "VirusTotal IP" });

  return { normalized, submitted, meta, vt, intel: { indicators, domain: dom, tls, ipIntel: ipIntel.length ? ipIntel : undefined } };
}

// --- Email address investigation ----------------------------------------------

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function emailSyntaxValid(addr: string): boolean {
  return addr.length <= 254 && EMAIL_RE.test(addr);
}

function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

/** Lookalike detection: domain labels within edit distance 1–2 of a brand,
    or containing a brand not at a label boundary. */
export function lookalikeBrands(domain: string): string[] {
  const d = domain.toLowerCase().replace(/^www\./, "");
  const labels = d.split(".");
  const hits = new Set<string>();
  for (const b of BRANDS) {
    const bare = b.replace(/[^a-z]/g, "");
    if (bare.length < 4) continue;
    for (const lab of labels) {
      const compact = lab.replace(/[^a-z0-9]/g, "");
      if (!compact) continue;
      if (compact === bare) continue; // exact brand label is fine (paypal.com)
      if (compact.includes(bare) && !lab.endsWith(bare) && !lab.startsWith(bare)) {
        // brand embedded mid-label, e.g. "paypalsecure" vs "secure-paypal"
        if (!lab.startsWith(bare + "-") && !lab.endsWith("-" + bare)) hits.add(b);
      }
      if (editDistance(compact, bare) === 1 || (editDistance(compact, bare) === 2 && bare.length >= 6)) hits.add(b);
    }
  }
  return [...hits].slice(0, 4);
}

export async function analyzeEmailAddress(address: string | null | undefined): Promise<EmailAddressIntel | null> {
  if (!address) return null;
  const addr = address.trim().toLowerCase();
  const at = addr.lastIndexOf("@");
  const domain = at > 0 ? addr.slice(at + 1) : null;
  const syntaxValid = emailSyntaxValid(addr);
  const isFree = !!(domain && FREE_MAIL.test("@" + domain));
  const isDisposable = !!(domain && DISPOSABLE.has(domain));
  const lookalikes = domain ? lookalikeBrands(domain) : [];
  let domainIntelResult: DomainIntel | null = null;
  if (domain && syntaxValid && !isDisposable) {
    domainIntelResult = await domainIntel(domain);
  } else if (domain && syntaxValid) {
    domainIntelResult = await dnsIntel(domain);
  }
  return {
    address: addr,
    domain,
    syntaxValid,
    isFreeProvider: isFree,
    isDisposable,
    lookalikeBrands: lookalikes,
    domainIntel: domainIntelResult,
  };
}

// --- Link extraction -----------------------------------------------------------

const LINK_RE = /https?:\/\/[^\s<>"')\]]+/gi;
const BARE_DOMAIN_RE = /\b((?:[a-z0-9-]+\.)+(?:com|net|org|io|co|in|info|biz|xyz|top|site|online|store|tech|app|dev|me|tv|cc|us|uk|de|fr|au|ca|jp|br|ru|cn|edu|gov|mil|int))(?:\/[^\s<>"')\]]*)?/gi;

/** Extract http(s) URLs from arbitrary text. */
export function extractLinks(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.match(LINK_RE) ?? []) {
    try {
      const u = new URL(m.replace(/[.,;:!?)\]]+$/, ""));
      if (u.protocol === "http:" || u.protocol === "https:") found.add(u.href);
    } catch { /* skip unparseable */ }
  }
  return [...found];
}

/** Lightweight intel for a secondary link: structure flags + DNS resolution +
    existing VT report + domain reputation. Never submits to VT. */
export async function linkIntel(url: string): Promise<ExtractedLink> {
  let domain = "";
  let flags: string[] = [];
  try {
    const u = new URL(url);
    domain = u.hostname.toLowerCase().replace(/^www\./, "");
    flags = urlFlags(u);
  } catch {
    flags = ["unparseable"];
  }
  const root = domain ? rootDomainOf(domain) : "";
  const [ips, vt, dom] = await Promise.all([
    domain ? resolveHostIps(domain) : Promise.resolve(undefined),
    (async () => {
      const n = normalizeUrl(url);
      return n ? lookupUrlReport(n) : null;
    })(),
    root && !isIpLiteral(root) ? domainIntel(root) : Promise.resolve(null),
  ]);
  return {
    url,
    domain,
    flags,
    intel: {
      domain: root || undefined,
      resolves: ips ? ips.length > 0 : false,
      vt: vt
        ? { status: vt.status, severity: vt.severity, stats: vt.stats, message: vt.message }
        : undefined,
      ...(dom?.vt?.reputation != null ? { reputation: dom.vt.reputation } : {}),
    },
  };
}
