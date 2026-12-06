// Backup LOOKSY insights tables (schema metadata + all rows) to backups/.
// Usage: node --env-file=.env.local scripts/backup-insights.mjs
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const dir = path.join(process.cwd(), "backups", `insights-${stamp}`);
await mkdir(dir, { recursive: true });

const tables = ["insights_articles", "insights_meta", "insights_refresh_runs"];
const summary = {};

for (const table of tables) {
  const rows = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await db
      .from(table)
      .select("*")
      .range(from, from + page - 1);
    if (error) {
      console.error(`${table}: query failed: ${error.message}`);
      process.exit(1);
    }
    rows.push(...(data ?? []));
    if (!data || data.length < page) break;
  }
  await writeFile(
    path.join(dir, `${table}.json`),
    JSON.stringify(rows, null, 2),
    "utf8"
  );
  summary[table] = rows.length;
  console.log(`${table}: ${rows.length} rows -> ${table}.json`);
}

await writeFile(
  path.join(dir, "manifest.json"),
  JSON.stringify({ createdAt: new Date().toISOString(), tables: summary }, null, 2),
  "utf8"
);
console.log(`Backup written to ${dir}`);
