export type InsightRegion = "india" | "global";

export type InsightCategory =
  | "Threats"
  | "Breaches"
  | "Phishing"
  | "Policy"
  | "Research"
  | "India";

export interface InsightArticle {
  /** canonical URL — dedupe key */
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  image?: string;
  publishedAt: string; // ISO 8601
  region: InsightRegion;
  categories: InsightCategory[];
}

export interface InsightsMeta {
  /** ISO timestamp of last successful refresh */
  lastSuccessAt?: string;
  /** ISO timestamp of last refresh attempt (success or failure) */
  lastAttemptAt?: string;
  /** error message from last failed attempt */
  lastError?: string;
  /** ISO timestamp of next scheduled refresh (Monday 00:00 UTC) */
  nextRefreshAt?: string;
}

export interface InsightsFeedState {
  configured: boolean;
  articles: InsightArticle[];
  meta: InsightsMeta;
  /** categories actually present in the data, for filter UI */
  categories: InsightCategory[];
}

// ---------------------------------------------------------------------------
// Editorial pipeline types (Supabase-backed published articles)
// ---------------------------------------------------------------------------

/** The seven public Security Insights categories. */
export const EDITORIAL_CATEGORIES = [
  "Phishing & Scams",
  "QR Code Scams",
  "Malware & Ransomware",
  "Data Breaches",
  "Privacy & Identity Theft",
  "Cybersecurity News & Vulnerabilities",
  "Online Safety Guides",
] as const;

export type EditorialCategory = (typeof EDITORIAL_CATEGORIES)[number];

export type ArticleStatus = "candidate" | "approved" | "rejected";
export type ArticleKind = "news" | "guide";

export interface ArticleBodyBlock {
  type: "p" | "h2" | "ul" | "ol" | "callout";
  text?: string;
  title?: string;
  items?: string[];
}

export interface ArticleReference {
  label: string;
  url: string;
}

export interface ArticleImage {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
  /** true when no publisher/curated image exists and a generated topic
      fallback is being used instead */
  generated?: boolean;
}

/** Normalized article shape consumed by the HTML renderer. */
export interface PublishedArticle {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  category: EditorialCategory | string;
  kind: ArticleKind;
  publishedAt: string; // ISO 8601
  updatedAt?: string;
  readMinutes: number;
  author: string;
  image: ArticleImage;
  tags: string[];
  body: ArticleBodyBlock[];
  references: ArticleReference[];
}

/** Row shape returned by Supabase for published articles. */
export interface InsightsArticleRow {
  id: string;
  slug: string | null;
  status: ArticleStatus;
  kind: ArticleKind;
  category: string | null;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  summary: string | null;
  source: string | null;
  url: string;
  canonical_url: string | null;
  image: string | null;
  image_alt: string | null;
  image_caption: string | null;
  image_credit: string | null;
  image_source: string | null;
  published_at: string;
  updated_at: string | null;
  approved_at: string | null;
  read_minutes: number | null;
  author: string | null;
  tags: string[] | null;
  body: ArticleBodyBlock[] | null;
  references: ArticleReference[] | null;
  region: InsightRegion | null;
  categories: string[] | null;
}
