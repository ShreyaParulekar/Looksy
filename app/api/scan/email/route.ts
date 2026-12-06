import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import {
  analyzeEmailAddress,
  extractLinks,
  linkIntel,
  urlFlags,
} from "@/lib/intel";
import type { EmailFinding, EmailScanResult, ExtractedLink } from "@/lib/scan-types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UP = [
  /\b(urgent|immediately|act now|right away|asap|within \d+\s*(hours?|minutes?|days?)|expires? soon|last chance|final notice|limited time)\b/i,
  /\b(account|card|payment|subscription|profile|wallet) (will be |is about to be |may be )?(suspended|locked|closed|cancelled|terminated|restricted|blocked)\b/i,
  /\b(verify|confirm|validate|update|reactivate|restore|unsuspend) (your |now\b)/i,
];
const THREAT = [
  /\b(legal action|lawsuit|court|arrest|warrant|police|fraud (case|investigation)|blacklist|permanent(ly)? (close|delete|ban))\b/i,
  /\b(lose|forfeit|lose access to) (your|all) (money|funds|account|data|access)\b/i,
];
const CR = [
  /\b(password|passcode|passwd|pin\b|otp|one[- ]one[- ]time (code|password)|cvv|cvc|card number|ssn|social security|aadhaar|aadhar|pan card|mother'?s maiden)\b/i,
  /\b(confirm|verify|update|re-?enter|validate|share|send|provide|enter) your (password|credentials|login|account details|payment details|otp|pin|card)\b/i,
  /\b(login|sign[- ]?in|username|email address) (and|&) (password|otp)\b/i,
];
const PAY = [
  /\b(wire transfer|gift cards?|crypto(currency)?|bitcoin|btc|usdt|prepaid cards?|moneygram|western union|voucher|recharge cards?)\b/i,
  /\b(pay|payment|transfer|send|deposit) (of |now |immediately |₹|\$|€|£|inr )?[\d,]+/i,
  /\b(dues?|fee|fine|penalty|charge|tax) (of |is |amount )?[\d,]+/i,
];
const ACT = [
  /\b(click (here|the link|below|this)|tap (here|the link)|open the attachment|download (the |this )?(file|attachment|invoice|document|app)|scan the qr)\b/i,
];
const ATTACH = /\b(?:attached|attachment|enclosed|please find|invoice|receipt|document|file)\b[^.\n]{0,60}\.(?:exe|scr|bat|cmd|ps1|vbs|js|jar|msi|dll|zip|rar|7z|docm|xlsm|iso|img)\b/i;
const BRANDS = [
  "paypal", "microsoft", "google", "apple", "icloud", "amazon", "netflix", "facebook", "instagram",
  "whatsapp", "linkedin", "dropbox", "dhl", "fedex", "irs", "hmrc", "binance", "coinbase",
  "metamask", "ledger", "trezor", "irctc", "sbi", "hdfc", "icici", "axis", "kotak", "paytm",
  "phonepe", "gpay", "bhim", "norton", "mcafee", "kaspersky", "steam", "epicgames", "adobe",
];

function extractAddr(v: string | null): { address?: string; displayName?: string; domain?: string } {
  if (!v) return {};
  const m = v.match(/^(.*)<([^>\s]+@[^>\s]+)>\s*$/) ?? v.match(/^([^\s<>]+@[^\s<>]+)$/);
  if (!m) return {};
  if (m.length === 3) {
    const displayName = m[1].trim().replace(/^"|"$/g, "") || undefined;
    const address = m[2].trim();
    const domain = address.split("@")[1]?.toLowerCase();
    return { address, displayName, domain };
  }
  const address = m[1].trim();
  const domain = address.split("@")[1]?.toLowerCase();
  return { address, domain };
}

function linkDomain(u: string): string | null {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch {
    return NextResponse.json({ error: "Analysis failed unexpectedly — please try again." }, { status: 500 });
  }
}

async function handle(request: Request) {
  if (!rateLimit(`email:${clientKey(request)}`, 10, 60000))
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Structured inputs: dedicated sender / subject / message / headers fields.
  // Legacy { text } (a whole pasted email) is still accepted.
  const senderIn = typeof body?.sender === "string" ? body.sender.trim() : "";
  const subjectIn = typeof body?.subject === "string" ? body.subject.trim() : "";
  const msgIn = typeof body?.message === "string" ? body.message.trim() : "";
  const hdrIn = typeof body?.headers === "string" ? body.headers.trim() : "";
  const legacyText = typeof body?.text === "string" ? body.text.trim() : "";
  const structured = !!(senderIn || subjectIn || msgIn || hdrIn);

  const text = structured
    ? [senderIn, subjectIn, msgIn, hdrIn].filter(Boolean).join("\n")
    : legacyText;
  if (!text) return NextResponse.json({ error: "Provide a sender address, subject, message or headers to analyse." }, { status: 400 });
  if (text.length > 60000) return NextResponse.json({ error: "Content too long (max 60,000 chars)." }, { status: 400 });
  if (!structured && text.length < 20)
    return NextResponse.json({ error: "Too short to analyse." }, { status: 400 });

  // ---- split header block from message body ----
  let headerBlock = "";
  let btxt = "";
  if (structured) {
    headerBlock = hdrIn;
    btxt = msgIn;
    // If the user pasted a complete raw message into the body field and left
    // headers empty, auto-split a leading header block out of it.
    if (!headerBlock && btxt) {
      const he = btxt.search(/\r?\n\r?\n/);
      const head = he >= 0 ? btxt.slice(0, he) : btxt.slice(0, 4000);
      if (/^(from|to|cc|bcc|subject|date|reply-to|return-path|received|authentication-results|mime-version|content-type):/im.test(head)) {
        headerBlock = he >= 0 ? btxt.slice(0, he) : "";
        btxt = he >= 0 ? btxt.slice(he).trim() : "";
      }
    }
    if (!btxt && !headerBlock) btxt = text;
  } else {
    const raw = /^(from|to|subject|reply-to|date|received|return-path|authentication-results):/im.test(text);
    const he = text.search(/\r?\n\r?\n/);
    headerBlock = raw ? (he >= 0 ? text.slice(0, he) : text) : "";
    btxt = raw && he >= 0 ? text.slice(he).trim() : text;
  }
  const hasHeaders = headerBlock.trim().length > 0;
  if (!btxt.trim()) btxt = headerBlock || text;

  const hdr = (n: string) => {
    const src = headerBlock || text;
    const m = src.match(new RegExp(`^${n}:[ \\t]*(.+?)(?=\\r?\\n[^ \\t]|\\r?\\n\\r?\\n|$)`, "ims"));
    return m ? m[1].replace(/\s+/g, " ").trim() : null;
  };

  const fromRaw = hdr("from");
  const rtRaw = hdr("reply-to");
  const rpRaw = hdr("return-path");
  const hdrSubject = hdr("subject");

  // Sender resolution: dedicated field wins; From header is the fallback.
  const senderField = extractAddr(senderIn || null);
  const fromParsed = extractAddr(fromRaw);
  const sender: { address?: string; displayName?: string; domain?: string } = senderField.address
    ? senderField
    : fromParsed.address
      ? fromParsed
      : senderIn
        ? { address: senderIn }
        : {};
  const senderSource: "field" | "header" | "none" = senderField.address
    ? "field"
    : fromParsed.address
      ? "header"
      : senderIn
        ? "field"
        : "none";

  const replyTo = extractAddr(rtRaw);
  const returnPath = extractAddr(rpRaw);
  const subject = subjectIn || hdrSubject || null;

  // ---- sender address + domain intelligence (real DNS/RDAP/VT lookups) ----
  const senderIntel = sender.address ? await analyzeEmailAddress(sender.address) : null;
  const fd = senderIntel?.domain ?? sender.domain ?? null;
  const rd = replyTo.domain ?? null;
  const rpd = returnPath.domain ?? null;
  const replyIntel =
    replyTo.address && (!senderIntel || replyTo.domain !== senderIntel.domain)
      ? await analyzeEmailAddress(replyTo.address)
      : null;

  const f: EmailFinding[] = [];
  let score = 0;
  const add = (
    label: string,
    detail: string,
    sev: EmailFinding["severity"],
    w: number,
    why?: string,
    action?: string
  ) => {
    f.push({ label, detail, severity: sev, why, action });
    score += w;
  };

  // ---- sender-field vs header consistency ----
  if (senderField.address && fromParsed.address && senderField.address !== fromParsed.address) {
    add(
      "Sender field differs from From header",
      `The sender you entered (${senderField.address}) does not match the From header (${fromParsed.address}).`,
      "warning",
      15,
      "When both are present they should agree — a mismatch can mean the header belongs to a different message or was edited.",
      "Analyse the address that actually sent the mail — the From header when headers are supplied."
    );
  }
  if (senderIn && !senderField.address && !sender.address?.includes("@")) {
    add(
      "Sender address unreadable",
      `"${senderIn.slice(0, 80)}" could not be parsed as an email address.`,
      "warning",
      8,
      "The sender field should contain a plain address like name@example.com."
    );
  }

  // ---- header / sender analysis ----
  if (hasHeaders) {
    if (!fromRaw && !senderField.address) {
      add("Missing sender", "No readable From header or sender address was found.", "warning", 15);
    } else {
      if (sender.displayName && fd) {
        const dn = sender.displayName.toLowerCase().replace(/[^a-z0-9]/g, "");
        const compactHost = fd.replace(/[^a-z0-9]/g, "");
        for (const b of BRANDS) {
          const bare = b.replace(/[^a-z]/g, "");
          if (dn.includes(bare) && !compactHost.includes(bare)) {
            add(
              "Brand impersonation in display name",
              `The display name "${sender.displayName}" invokes ${b} but the sender domain is ${fd}.`,
              "critical",
              30,
              "Scammers borrow trusted brand names in the visible sender name while sending from unrelated domains.",
              "Check the actual email address/domain, not just the display name, before trusting the message."
            );
            break;
          }
        }
      }
      if (rd && fd && rd !== fd) {
        add(
          "Sender / Reply-To mismatch",
          `Reply-To domain (${rd}) differs from From domain (${fd}) — replies go somewhere else.`,
          "critical",
          30,
          "A mismatch means the visible sender and the reply destination are controlled by different parties — a classic phishing pattern.",
          "Reply only to the address shown in From, or contact the organisation through its official website."
        );
      } else if (rtRaw && !rd) {
        add("Reply-To present", "A separate Reply-To header is set. Verify it matches the sender's real domain.", "info", 5);
      }
      if (rpd && fd && rpd !== fd) {
        add(
          "Return-Path mismatch",
          `Return-Path domain (${rpd}) differs from From domain (${fd}).`,
          "warning",
          12,
          "Bounces would go to a different domain than the claimed sender — sometimes legitimate (mailing lists), often spoofing.",
          "Treat with extra caution; verify via a second channel."
        );
      }
      const freeMail = /@(gmail|yahoo|outlook|hotmail|proton|aol|icloud|rediff|gmx)\./i;
      if (fd && freeMail.test("@" + fd) && sender.displayName && /\b(official|support|security|billing|verify|help ?desk|team)\b/i.test(sender.displayName)) {
        add(
          "Free-mail sender posing as support",
          `Sender "${sender.displayName}" uses a free email provider (${fd}) while claiming an official role.`,
          "warning",
          15,
          "Real company support almost never operates from free webmail addresses.",
          "Find the organisation's official contact details independently and verify."
        );
      }
    }
  } else {
    add(
      "No headers supplied",
      "Message headers were not provided, so sender authentication (SPF/DKIM/DMARC), routing and Reply-To/Return-Path checks could not be performed. Sender address/domain checks still ran where possible.",
      "info",
      0,
      "Authentication headers are the strongest signal for spotting spoofed senders.",
      "In your mail client, use 'Show original' / 'View message source' and paste the headers into the headers field."
    );
  }

  // ---- sender address / domain intelligence findings ----
  const intelFindings = (intel: NonNullable<typeof senderIntel>, who: string) => {
    if (!intel.syntaxValid)
      add(`${who} address syntax`, `"${intel.address}" is not a syntactically valid email address.`, "warning", 10,
        "Malformed addresses are sometimes used to confuse display logic or evade filters.");
    if (intel.isDisposable)
      add(`${who} uses a disposable email domain`, `${intel.domain} is a known throwaway-mail provider — the sender cannot be traced or contacted later.`, "critical", 25,
        "Legitimate organisations do not send important mail from disposable addresses.",
        "Never reply with personal or payment information.");
    if (intel.lookalikeBrands.length)
      add(`${who} domain resembles a known brand`, `${intel.domain} looks similar to ${intel.lookalikeBrands.join(", ")} but is a different domain.`, "critical", 25,
        "Brand-lookalike domains are the most common phishing infrastructure.",
        "Reach the organisation through its official website — never through this address.");
    const di = intel.domainIntel;
    if (!di) return;
    if (di.vt?.reputation != null && di.vt.reputation < 0)
      add(`${who} domain has negative reputation`, `VirusTotal community reputation for ${di.domain} is ${di.vt.reputation}.`, "warning", 20,
        "Negative reputation means this domain has been reported for abuse.",
        "Treat mail from this domain with strong suspicion.");
    const reg = di.rdap?.registered;
    if (reg) {
      const ageDays = Math.floor((Date.now() - new Date(reg).getTime()) / 86400000);
      if (ageDays >= 0 && ageDays < 30)
        add(`${who} domain is very new`, `${di.domain} was registered ${ageDays} day(s) ago (${reg.slice(0, 10)}).`, "warning", 12,
          "Phishing domains are typically registered days or weeks before use.");
      else if (ageDays >= 0)
        add(`${who} domain age`, `${di.domain} registered ${reg.slice(0, 10)}${di.rdap?.registrar ? ` via ${di.rdap.registrar}` : ""}.`, "info", 0);
    }
    if (di.mx !== undefined && di.mx.length === 0)
      add(`${who} domain has no mail servers`, `No MX records were found for ${di.domain} — it may not be able to receive replies.`, "warning", 10,
        "A From domain with no MX is unusual for a real organisation.");
    if (di.spf === null && di.dmarc === null)
      add(`${who} domain publishes no email-auth DNS`, `${di.domain} has no SPF or DMARC record — it cannot authenticate its outgoing mail.`, "info", 4,
        "This is DNS configuration, not proof about this specific message — but domains that can't authenticate mail are riskier to trust.");
  };
  if (senderIntel) intelFindings(senderIntel, "Sender");
  if (replyIntel) intelFindings(replyIntel, "Reply-To");

  // ---- links: structure flags for all, deep intel (existing VT report +
  //      domain reputation + DNS) for up to 5 — never a fresh VT submission ----
  const linkMatches = [...new Set<string>(extractLinks(btxt))];
  const links: ExtractedLink[] = await Promise.all(
    linkMatches.slice(0, 5).map((u) => linkIntel(u))
  );
  for (const u of linkMatches.slice(5, 25)) {
    const dom = linkDomain(u);
    let flags: string[] = [];
    try {
      flags = urlFlags(new URL(u));
    } catch {
      flags = ["unparseable"];
    }
    links.push({ url: u, domain: dom ?? "", flags });
  }
  const domains = [...new Set(links.map((l) => l.domain).filter(Boolean))];
  const riskyLinks = links.filter((l) => l.flags.some((x) => ["url-shortener", "ip-literal", "high-risk-tld", "idn-or-punycode", "embedded-credentials", "unusual-port", "brand-name-in-domain"].includes(x)));
  const engineFlagged = links.filter((l) => l.intel?.vt?.severity === "malicious" || l.intel?.vt?.severity === "suspicious");
  if (engineFlagged.length) {
    const mal = engineFlagged.filter((l) => l.intel?.vt?.severity === "malicious");
    add(
      "Link destination flagged by engines",
      `${engineFlagged.length} link(s) have existing VirusTotal detections${mal.length ? ` — ${mal.length} malicious` : ""}: ${engineFlagged.slice(0, 3).map((l) => l.domain || l.url.slice(0, 40)).join(", ")}.`,
      mal.length ? "critical" : "warning",
      mal.length ? 30 : 20,
      "These destinations already have malicious/suspicious engine reports — independent of this email's content.",
      "Do not open these links; report the email."
    );
  }
  if (links.length) {
    if (riskyLinks.length) {
      add(
        "Suspicious link destination",
        `${riskyLinks.length} of ${links.length} link(s) use a shortener, raw IP, high-risk domain or other red flag: ${riskyLinks.slice(0, 3).map((l) => l.domain || l.url.slice(0, 40)).join(", ")}.`,
        "critical",
        25,
        "Shorteners hide the real destination; IP literals and lookalike domains are common phishing infrastructure.",
        "Hover to preview the real URL, or paste it into a link scanner before clicking. Never enter credentials on the landing page."
      );
    } else {
      add("Links present", `${links.length} link(s) found across ${domains.length} domain(s) — verify each destination before clicking.`, "info", 5);
    }
    // link domain vs sender domain
    if (fd) {
      const foreign = domains.filter((d) => d && !d.endsWith(fd) && !fd.endsWith(d) && !d.includes(fd.split(".").slice(-2).join(".")));
      const sameOrg = domains.filter((d) => d && (d === fd || d.endsWith("." + fd) || fd.endsWith("." + d)));
      if (foreign.length && !sameOrg.length) {
        add(
          "Links leave the sender's domain",
          `No link stays on ${fd}; destinations include ${foreign.slice(0, 3).join(", ")}.`,
          "warning",
          12,
          "Legitimate companies usually link to their own domains. Off-domain links are where phishing pages live.",
          "Check that the destination domain is genuinely related to the claimed organisation."
        );
      }
    }
  } else {
    add("No links found", "No URLs were detected in the message body.", "info", 0);
  }

  // ---- body heuristics ----
  const uh = UP.filter((p) => p.test(btxt)).length;
  if (uh >= 2)
    add("Heavy urgency language", "Multiple urgency/threat phrases — pressure is a scammer's primary tool.", "warning", 15,
      "Scammers rush you into acting before you think; legitimate organisations rarely combine several pressure tactics.",
      "Deliberately wait and verify through an independent channel before responding.");
  else if (uh === 1)
    add("Urgency language", "The message pressures quick action.", "warning", 8,
      "Urgency reduces the chance you will verify the request.",
      "Slow down — real emergencies can wait ten minutes for verification.");
  const th = THREAT.filter((p) => p.test(btxt)).length;
  if (th) add("Threats or consequences", "The message threatens account closure, legal action or loss of funds.", "warning", 15,
    "Fear-based pressure is a hallmark of phishing and advance-fee scams.",
    "Contact the organisation directly using official contact details — never the ones in the email.");
  if (CR.some((p) => p.test(btxt)))
    add("Requests sensitive information", "Asks for passwords, codes, PINs or card details.", "critical", 30,
      "No legitimate service asks for passwords, OTPs or card numbers by email or message.",
      "Never reply with credentials. Change the password on the real site if you already shared any.");
  if (PAY.some((p) => p.test(btxt)))
    add("Unusual payment request", "Asks for immediate payment, gift cards, crypto or wire transfers.", "critical", 25,
      "Untraceable or irreversible payment methods are preferred by fraudsters.",
      "Verify the invoice/request through the organisation's official billing channel.");
  if (ACT.some((p) => p.test(btxt)) && !links.length)
    add("Action instruction without visible link", "The message instructs clicking/downloading but no URL was detected — the link may be hidden in an attachment or image.", "warning", 10,
      "Attackers hide payloads in images, attachments or obfuscated text to evade link scanning.",
      "Do not open attachments or follow instructions; verify separately.");
  if (ATTACH.test(btxt))
    add("Risky attachment mentioned", "The message references a document/file that could carry malware.", "warning", 15,
      "Invoices, receipts and 'documents' are the most common malware delivery vector.",
      "Do not open the attachment; confirm with the sender via a known channel.");
  if (/\b(dear (customer|user|sir|madam)|valued customer|hello (customer|user)|dear (sir|madam))\b/i.test(btxt))
    add("Generic greeting", "No personal address — common in bulk phishing.", "info", 4);

  // subject / formatting irregularities
  if (subject) {
    const caps = (subject.match(/[A-Z]/g) || []).length;
    const letters = (subject.match(/[a-zA-Z]/g) || []).length;
    if (letters > 8 && caps / letters > 0.75)
      add("All-caps subject", `Subject "${subject.slice(0, 80)}" is almost entirely uppercase.`, "warning", 6,
        "Phishing templates often shout to trigger panic.",
        "Treat shouty, alarming subjects as a warning sign.");
    const excl = (subject.match(/!/g) || []).length;
    if (excl >= 3)
      add("Excessive punctuation", "The subject uses multiple exclamation marks.", "info", 3);
    for (const b of BRANDS) {
      const bare = b.replace(/[^a-z]/g, "");
      const s = subject.toLowerCase();
      if (s.includes(bare) && !(fd && fd.includes(bare)) && !(rpd && rpd.includes(bare))) {
        add("Brand name in subject, unrelated sender", `Subject mentions ${b} but neither sender domain (${fd ?? "unknown"}) nor return-path (${rpd ?? "unknown"}) is related.`, "warning", 14,
          "Brand names in subjects are used to borrow trust the sender does not have.",
          "Verify the request through the brand's official site or app.");
        break;
      }
    }
  }

  // ---- authentication results ----
  const authRaw = hdr("authentication-results");
  let auth: EmailScanResult["auth"] = null;
  if (authRaw) {
    const spf = /spf=(\w+)/i.exec(authRaw)?.[1]?.toLowerCase();
    const dkim = /dkim=(\w+)/i.exec(authRaw)?.[1]?.toLowerCase();
    const dmarc = /dmarc=(\w+)/i.exec(authRaw)?.[1]?.toLowerCase();
    const receivedCount = (headerBlock.match(/^received:/gim) || []).length || (text.match(/^received:/gim) || []).length;
    auth = { spf, dkim, dmarc, authResultsRaw: authRaw.slice(0, 400), receivedHops: receivedCount || undefined };
    const bad = [
      [spf === "fail" || spf === "softfail" || spf === "permerror" || spf === "temperror", "SPF " + (spf ?? "missing")],
      [dkim === "fail" || dkim === "permerror" || dkim === "temperror", "DKIM " + (dkim ?? "missing")],
      [dmarc === "fail" || dmarc === "permerror" || dmarc === "temperror", "DMARC " + (dmarc ?? "missing")],
    ].filter(([b]) => b) as [boolean, string][];
    if (bad.length) {
      add(
        "Sender authentication failed",
        `Authentication-Results reports ${bad.map(([, n]) => n).join(", ")}.`,
        "critical",
        30,
        "SPF/DKIM/DMARC failures mean the message likely did not come from the domain it claims.",
        "Do not trust the sender identity; delete or report the message."
      );
    } else if (spf === "pass" && dkim === "pass") {
      add("Sender authenticated", "SPF and DKIM both pass — the sending domain checks out.", "info", -5,
        "Authentication passing reduces (but does not eliminate) spoofing risk.",
        "Still verify unexpected requests through official channels.");
    } else {
      add("Partial authentication", `SPF=${spf ?? "?"}, DKIM=${dkim ?? "?"}, DMARC=${dmarc ?? "?"} — not all checks passed cleanly.`, "warning", 8,
        "Partial authentication leaves room for spoofing or forwarding artefacts.",
        "Treat the message with caution and verify independently.");
    }
  } else if (hasHeaders) {
    add("No Authentication-Results header", "The supplied headers do not include Authentication-Results, so SPF/DKIM/DMARC could not be evaluated.", "info", 0,
      "Receiving servers add this header; without it, sender verification is incomplete.",
      "Include the full 'Show original' header block for the strongest check.");
  }

  score = Math.max(0, Math.min(score, 100));
  // Heuristic analysis can flag risk but can never prove an email is safe —
  // scores below the "concerning indicators" band stay UNKNOWN/UNVERIFIED.
  const verdict: EmailScanResult["verdict"] =
    score >= 60 ? "malicious" : score >= 30 ? "suspicious" : score >= 10 ? "suspicious" : "unknown";
  const summaryText =
    score >= 60
      ? "Multiple strong phishing indicators were detected."
      : score >= 30
        ? "Concerning indicators were found — caution is warranted."
        : score >= 10
          ? "A few weak indicators were found; nothing conclusive."
          : "No strong indicators found — the message could not be verified as safe.";
  const authNote = authRaw
    ? "SPF/DKIM/DMARC values above come from the message's Authentication-Results header — what the receiving server observed for THIS message. They are distinct from the DNS records the sender domain publishes (checked separately in sender-domain intelligence)."
    : hasHeaders
      ? "Headers were supplied but no Authentication-Results header was found, so message-level SPF/DKIM/DMARC could not be evaluated. Sender-domain DNS records (SPF/DMARC/MX) were checked separately — publishing a record is not the same as this message passing authentication."
      : "No headers were supplied: sender address/domain DNS checks ran where possible, but message authentication (SPF/DKIM/DMARC results), routing headers and sender-vs-reply mismatches could not be verified. Paste the full raw message headers for those checks.";
  const r: EmailScanResult = {
    findings: f,
    score,
    verdict,
    summary: `${summaryText} Heuristic score ${score}/100.`,
    disclaimer:
      "This combines a transparent rule-based heuristic analysis with real DNS/RDAP/VirusTotal lookups where available. It flags patterns commonly associated with phishing but cannot confirm a message is malicious. When in doubt, contact the organisation directly.",
    sender: { address: sender.address ?? null, displayName: sender.displayName ?? null, domain: fd },
    senderSource,
    provided: {
      sender: !!senderIn,
      subject: !!subjectIn,
      message: !!msgIn,
      headers: hasHeaders,
    },
    replyTo: { address: replyTo.address ?? null, domain: rd ?? null, mismatch: !!(rd && fd && rd !== fd) },
    returnPath: { address: returnPath.address ?? null, domain: rpd ?? null, mismatch: !!(rpd && fd && rpd !== fd) },
    subject,
    hasHeaders,
    auth,
    links: links.length ? links.slice(0, 25) : [],
    domains,
    senderIntel,
    authNote,
  };
  return NextResponse.json(r);
}
