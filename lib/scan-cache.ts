import { createHash } from "crypto";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { UrlScanResult } from "@/lib/scan-types";
const T="url_reputation_cache",TTL=86400000;
export const urlHash=(u:string)=>createHash("sha256").update(u.trim().toLowerCase()).digest("hex");
export async function getCachedUrlScan(url:string){const s=getSupabaseServer();if(!s)return null;try{const{data,error}=await s.from(T).select("stats,severity,categories,created_at").eq("url_hash",urlHash(url)).maybeSingle();if(error||!data)return null;if(Date.now()-new Date(data.created_at).getTime()>TTL)return null;return{url,status:"complete"as const,stats:data.stats as any,severity:data.severity as any,categories:(data.categories as string[]|null)??undefined}}catch{return null}}
export async function setCachedUrlScan(r:UrlScanResult){if(r.status!=="complete"||!r.stats)return;const s=getSupabaseServer();if(!s)return;try{await s.from(T).upsert({url_hash:urlHash(r.url),stats:r.stats,severity:r.severity??"unknown",categories:r.categories??[],created_at:new Date().toISOString()},{onConflict:"url_hash"})}catch{}}
