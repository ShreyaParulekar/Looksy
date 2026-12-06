import { EDITORIAL_CATEGORIES, type EditorialCategory, type InsightCategory, type InsightRegion } from "./types";

export interface FeedDef {
  name: string;
  url: string;
  region: InsightRegion;
  /** override source name for direct publisher feeds */
  sourceName?: string;
}

export const FEEDS: FeedDef[] = [
  // India-focused (Google News RSS, India edition)
  {
    name: "GN-IN-cyber",
    url: "https://news.google.com/rss/search?q=cybersecurity+OR+%22cyber+crime%22+OR+hacking+OR+ransomware&hl=en-IN&gl=IN&ceid=IN:en",
    region: "india",
  },
  {
    name: "GN-IN-breach",
    url: "https://news.google.com/rss/search?q=%22data+breach%22+OR+%22data+leak%22+OR+phishing+India&hl=en-IN&gl=IN&ceid=IN:en",
    region: "india",
  },
  {
    name: "GN-IN-scam",
    url: "https://news.google.com/rss/search?q=UPI+OR+%22banking+fraud%22+OR+%22WhatsApp+scam%22+OR+%22KYC+scam%22+OR+%22cyber+crime%22+India&hl=en-IN&gl=IN&ceid=IN:en",
    region: "india",
  },
  // Global (Google News RSS)
  {
    name: "GN-global-cyber",
    url: "https://news.google.com/rss/search?q=cybersecurity+OR+%22cyber+attack%22+OR+ransomware+OR+%22data+breach%22&hl=en-US&gl=US&ceid=US:en",
    region: "global",
  },
  // Direct publisher feeds
  {
    name: "thehackernews",
    url: "https://feeds.feedburner.com/TheHackersNews",
    region: "global",
    sourceName: "The Hacker News",
  },
  {
    name: "bleepingcomputer",
    url: "https://www.bleepingcomputer.com/feed/",
    region: "global",
    sourceName: "BleepingComputer",
  },
  {
    name: "securityweek",
    url: "https://www.securityweek.com/feed/",
    region: "global",
    sourceName: "SecurityWeek",
  },
];

const CATEGORY_RULES: [RegExp, InsightCategory][] = [
  [/ransom|malware|virus|trojan|botnet|spyware|backdoor|zero-?day|exploit/i, "Threats"],
  [/breach|leak|stolen|exposed|dump|hack of|hacked|compromis/i, "Breaches"],
  [/phish|smishing|vishing|impersonat|scam|fraud/i, "Phishing"],
  [/policy|regulation|law|government|parliament|minister|cert-in|directive|ban|ruling|court/i, "Policy"],
  [/ai |artificial intelligence|llm|machine learning|research|study|report finds|analysis/i, "Research"],
  [/india|indian|rbi|sebi|meitY|CERT-In|UPI|aadhaar|mumbai|delhi|bangalore|chennai|hyderabad|pune|kolkata|new delhi/i, "India"],
];

export function categorize(title: string, summary: string): InsightCategory[] {
  const text = `${title} ${summary}`;
  const cats = new Set<InsightCategory>();
  for (const [re, cat] of CATEGORY_RULES) {
    if (re.test(text)) cats.add(cat);
  }
  return cats.size ? [...cats] : ["Threats"];
}

export const RETENTION_DAYS = 30;
export const REJECTED_RETENTION_DAYS = 90;
// Weekly discovery: every Monday 00:00 UTC (= 05:30 IST)
export const SCHEDULE_UTC_DAY = 1; // Monday
export const SCHEDULE_UTC_HOUR = 0;
export const SCHEDULE_UTC_MINUTE = 0;

// ---------------------------------------------------------------------------
// Editorial layer: map feed items onto the seven public categories and reject
// obvious non-editorial noise (marketing, earnings, events, listicles).
// ---------------------------------------------------------------------------

const EDITORIAL_RULES: [RegExp, EditorialCategory][] = [
  [/qr[\s-]?code|scan.{0,30}\bqr\b/i, "QR Code Scams"],
  [/phish|smishing|vishing|scam|fraud|impersonat|spoof|social engineering|\botp\b|one[- ]time (?:password|pin)|kyc|job scam|investment scam|crypto(?:currency)? scam|deepfake|payment app|upi /i, "Phishing & Scams"],
  [/ransom|malware|trojan|spyware|botnet|worm|backdoor|infostealer|stealer|keylogger|cryptojack|clipper|virus/i, "Malware & Ransomware"],
  [/data breach|breach|data leak|leak|stolen|exposed|dump|compromis|credential|\bpii\b|unauthori[sz]ed access|hackers? (?:steal|access|target)|cyber ?attack|hacked/i, "Data Breaches"],
  [/privacy|identity theft|sim[- ]?swap|doxx|stalkerware|data broker|surveillance|location tracking|\bgdpr\b|\bdpdp\b|cookie|tracker|adtech|right to erasure/i, "Privacy & Identity Theft"],
  [/vulnerabilit|cve-|exploit|zero[- ]?day|patch|security update|advisory|cert-in|cisa|kev|apt\d|threat actor|espionage|nation[- ]?state|hack|breach|attack|outage|infosec|cybersecurity|security flaw|flaw|bug|backdoor|ransom|malware|phish|scam|breach/i, "Cybersecurity News & Vulnerabilities"],
];

/** First matching editorial category, or null when nothing fits. */
export function editorialCategory(title: string, summary: string): EditorialCategory | null {
  const text = `${title} ${summary}`;
  for (const [re, cat] of EDITORIAL_RULES) {
    if (re.test(text)) return cat;
  }
  return null;
}

const NOISE_RULES: RegExp[] = [
  /webinar|ebook|white[- ]?paper|report download|pricing|price (?:increase|change|update|cut)|q[1-4]\b.{0,20}(?:report|earnings|results|revenue)|earnings (?:report|results|call|beat|miss)|fiscal (?:year|quarter)|hiring|job opening|careers?\b|series [a-d]\b|raises? \$|funding round|acquires|acquisition of|acquired by|appointed (?:as )?(?:ceo|cto|cfo|president)|resigns|steps down|podcast|newsletter|digest|opinion|column|review:|hands[- ]?on|best \d+|top \d+|magic quadrant|forrester wave|market (?:report|forecast|size|share)|gartner|predicts|forecast/i,
];

/** True when the item is plausibly an editorial news story, not noise. */
export function isEditoriallyRelevant(title: string, summary: string): boolean {
  if (title.trim().length < 20) return false;
  if (NOISE_RULES.some((re) => re.test(`${title} ${summary}`))) return false;
  return editorialCategory(title, summary) !== null;
}
