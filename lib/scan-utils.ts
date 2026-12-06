import { promises as dns } from "dns";
import type { UrlMeta } from "@/lib/scan-types";

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^\[?[0-9a-f:]+\]?$/i;

// Common two-level public suffixes — best-effort root-domain extraction.
const SECOND_LEVEL = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au",
  "co.in", "co.jp", "or.jp", "com.br", "com.cn", "co.nz", "co.za",
  "com.mx", "com.sg", "com.hk", "co.kr", "com.tr", "co.id", "com.my",
]);

export function rootDomainOf(hostname: string): string {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  const parts = h.split(".");
  if (parts.length <= 2) return h;
  const last2 = parts.slice(-2).join(".");
  if (SECOND_LEVEL.has(last2) && parts.length >= 3) return parts.slice(-3).join(".");
  return last2;
}

/**
 * Normalise a user-supplied URL: trims whitespace, adds https:// when no
 * scheme is present, validates protocol/host. Returns null when invalid.
 */
export function normalizeUrl(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  // Real URLs never contain literal whitespace — drop it (covers pasted
  // line-breaks and stray spaces) rather than rejecting the input.
  s = s.replace(/\s+/g, "");
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) s = "https://" + s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (!u.hostname) return null;
  // URL() is lenient — reject hostnames containing characters that can never
  // appear in DNS names or IP literals (e.g. "ht!tp" parses as a host).
  const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const isIp = IPV4.test(host) || IPV6.test(host);
  if (!isIp && !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(host)) return null;
  if (u.href.length > 2048) return null;
  return u.href;
}

export function urlMeta(submitted: string, normalized: string, ips?: string[]): UrlMeta {
  let u: URL | null = null;
  try {
    u = new URL(normalized);
  } catch {
    /* keep meta minimal */
  }
  const hostname = u?.hostname ?? undefined;
  const isIp = hostname ? IPV4.test(hostname) || IPV6.test(hostname.replace(/^\[|\]$/g, "")) : false;
  let root: string | undefined;
  let sub: string | undefined;
  if (hostname && !isIp) {
    root = rootDomainOf(hostname);
    sub = hostname === root ? undefined : hostname.slice(0, hostname.length - root.length - 1) || undefined;
  }
  return {
    submitted,
    normalized,
    protocol: u?.protocol?.replace(":", ""),
    hostname,
    rootDomain: root,
    subdomain: sub || undefined,
    path: u ? (u.pathname === "/" ? "/" : u.pathname) : undefined,
    hasQuery: !!u?.search,
    hasFragment: !!u?.hash,
    port: u?.port || undefined,
    isIpLiteral: isIp || undefined,
    ips,
  };
}

/** Resolve a hostname to a few IPs. Never connects — DNS only. */
export async function resolveHostIps(hostname: string | undefined): Promise<string[] | undefined> {
  if (!hostname) return undefined;
  if (IPV4.test(hostname) || IPV6.test(hostname.replace(/^\[|\]$/g, ""))) return [hostname];
  try {
    const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000));
    const v4 = await Promise.race([dns.resolve4(hostname).catch(() => [] as string[]), timeout]).catch(() => [] as string[]);
    const v6 = await Promise.race([dns.resolve6(hostname).catch(() => [] as string[]), timeout]).catch(() => [] as string[]);
    const all = [...v4, ...v6].slice(0, 4);
    return all.length ? all : undefined;
  } catch {
    return undefined;
  }
}
