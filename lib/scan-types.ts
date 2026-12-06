export type ScanSeverity = "clean" | "suspicious" | "malicious" | "unknown";

export interface EngineFinding {
  engine: string;
  category: string;
  result: string;
}

export interface UrlStats {
  malicious: number;
  suspicious: number;
  harmless: number;
  undetected: number;
  timeout?: number;
  totalEngines: number;
  engines?: EngineFinding[];
}

export type ScanStatus = "complete" | "pending" | "unavailable" | "error";

export interface UrlMeta {
  submitted: string;
  normalized: string;
  protocol?: string;
  hostname?: string;
  rootDomain?: string;
  subdomain?: string;
  path?: string;
  hasQuery?: boolean;
  hasFragment?: boolean;
  port?: string;
  isIpLiteral?: boolean;
  isIdn?: boolean;
  ips?: string[];
}

export interface UrlIndicator {
  label: string;
  detail: string;
  severity: "info" | "warning" | "critical";
  source: string;
  why?: string;
  action?: string;
}

export interface DomainIntel {
  domain: string;
  a?: string[];
  aaaa?: string[];
  mx?: { exchange: string; priority: number }[];
  ns?: string[];
  cname?: string[];
  /** Raw SPF TXT record (v=spf1 …) — DNS configuration, not auth result. */
  spf?: string | null;
  /** DMARC policy tag (p=…) — DNS configuration, not auth result. */
  dmarc?: string | null;
  rdap?: {
    registrar?: string;
    registered?: string;
    expires?: string;
    updated?: string;
    statuses?: string[];
  } | null;
  vt?: {
    reputation?: number;
    categories?: string[];
    asn?: string;
    country?: string;
    aRecords?: string[];
  } | null;
  /** Sources that failed or returned nothing — never silently omitted. */
  unavailable?: string[];
}

export interface TlsInfo {
  host: string;
  port: number;
  protocol?: string;
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  daysToExpiry?: number;
  hostnameMatch?: boolean;
  error?: string;
}

export interface UrlIntel {
  indicators: UrlIndicator[];
  domain?: DomainIntel | null;
  tls?: TlsInfo | null;
  ipIntel?: { ip: string; reputation?: number; country?: string; asOwner?: string; network?: string }[];
}

export interface UrlScanResult {
  url: string;
  normalizedUrl?: string;
  meta?: UrlMeta;
  status: ScanStatus;
  message?: string;
  stats?: UrlStats;
  severity?: ScanSeverity;
  categories?: string[];
  scannedAt?: string;
  provider?: string;
  extra?: Record<string, unknown>;
  intel?: UrlIntel;
}

export interface EmailFinding {
  label: string;
  detail: string;
  severity: "info" | "warning" | "critical";
  why?: string;
  action?: string;
}

export interface EmailAuthResult {
  spf?: string;
  dkim?: string;
  dmarc?: string;
  authResultsRaw?: string;
  receivedHops?: number;
}

export interface ExtractedLink {
  url: string;
  domain: string;
  flags: string[];
  /** Existing-report VT lookup + domain intel — never a fresh submission. */
  intel?: {
    vt?: { status: string; severity?: ScanSeverity; stats?: UrlStats; message?: string };
    domain?: string;
    resolves?: boolean;
    reputation?: number;
  };
}

export interface EmailAddressIntel {
  address?: string | null;
  domain?: string | null;
  syntaxValid: boolean;
  isFreeProvider: boolean;
  isDisposable: boolean;
  lookalikeBrands: string[];
  domainIntel?: DomainIntel | null;
}

export interface EmailScanResult {
  findings: EmailFinding[];
  score: number;
  verdict?: ScanSeverity;
  summary: string;
  disclaimer: string;
  sender?: { address?: string | null; displayName?: string | null; domain?: string | null };
  /** Where the analysed sender address came from: dedicated field, From header, or none. */
  senderSource?: "field" | "header" | "none";
  /** Which dedicated inputs the client supplied. */
  provided?: { sender?: boolean; subject?: boolean; message?: boolean; headers?: boolean };
  replyTo?: { address?: string | null; domain?: string | null; mismatch?: boolean };
  returnPath?: { address?: string | null; domain?: string | null; mismatch?: boolean };
  subject?: string | null;
  hasHeaders: boolean;
  auth?: EmailAuthResult | null;
  links?: ExtractedLink[];
  domains?: string[];
  senderIntel?: EmailAddressIntel | null;
  /** Distinguishes DNS-published auth config from actual message auth results. */
  authNote?: string;
}

export interface ReceiptField {
  label: string;
  value: string | null;
  confidence: "high" | "medium" | "low";
}
export interface ReceiptScanResult {
  status: "complete" | "partial" | "unavailable" | "error";
  message?: string;
  ocrUsed: boolean;
  fields: ReceiptField[];
  indicators: { label: string; detail: string; severity: "info" | "warning" }[];
  recommendations: string[];
  disclaimer: string;
}

export interface FileScanResult {
  filename: string;
  sha256: string;
  size?: number;
  fileType?: string | null;
  /** Client-side magic-byte sniff — a hint, cross-checked against VT's own type data. */
  clientSniff?: string | null;
  extensionMismatch?: boolean;
  status: ScanStatus | "needs_upload";
  message?: string;
  /** Machine-readable failure category when status is unavailable/error —
      e.g. "auth", "quota", "rate", "provider", "network", "timeout",
      "bad_response", "rejected". For diagnostics; the UI shows `message`. */
  failureKind?: string;
  stats?: UrlStats;
  severity?: ScanSeverity;
  scannedAt?: string;
  provider?: string;
  reportExists?: boolean;
  meta?: {
    md5?: string;
    sha1?: string;
    typeDescription?: string;
    meaningfulName?: string;
    names?: string[];
    magic?: string;
    timesSubmitted?: number;
    lastAnalysisDate?: number;
    reputation?: number;
  };
  uploaded?: boolean;
}
