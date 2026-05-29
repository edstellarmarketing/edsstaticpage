// Apply a .sql file to the self-hosted Supabase via the pg-meta query endpoint.
// Usage: node supabase/apply.mjs <path-to.sql>
// Reads SUPABASE URL + service-role key from .env.local.
import { readFileSync } from "node:fs";

function loadEnv() {
  const txt = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const env = {};
  for (const line of txt.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const file = process.argv[2];
if (!file) {
  console.error("Usage: node supabase/apply.mjs <path-to.sql>");
  process.exit(1);
}

const sql = readFileSync(file, "utf8");

const res = await fetch(`${url}/pg/query`, {
  method: "POST",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ query: sql }),
});

const text = await res.text();
console.log(`HTTP ${res.status}`);
console.log(text.slice(0, 2000));
process.exit(res.ok ? 0 : 1);
