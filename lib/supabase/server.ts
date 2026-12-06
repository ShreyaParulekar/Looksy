import { createClient, type SupabaseClient } from "@supabase/supabase-js";
let c:SupabaseClient|null=null;
export function getSupabaseServer(){if(c)return c;const u=process.env.SUPABASE_URL??process.env.NEXT_PUBLIC_SUPABASE_URL;const k=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!u||!k)return null;c=createClient(u,k,{auth:{persistSession:false,autoRefreshToken:false}});return c}
