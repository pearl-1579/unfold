/* Loads official wage files into src/data/wages, then re-run the seed.
   Canada:    npx tsx scripts/import-wages.ts CA wages.csv   (Job Bank "Wages" CSV from open.canada.ca)
   Australia: npx tsx scripts/import-wages.ts AU pay.csv     (columns: code, title, weekly; optional: date) */
import { readFileSync, writeFileSync } from "node:fs";
import { CAREERS } from "../src/data/careers";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; } else if (ch === '"') quoted = true; else if (ch === ",") { row.push(cell); cell = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += ch; }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter((r) => r.some((c) => c.trim()));
}
type Out = Record<string, { title: string; low?: number; median: number; high?: number; date: string }>;
const num = (s?: string) => { const n = Number((s ?? "").replace(/[$,\s]/g, "")); return Number.isFinite(n) && n > 0 ? n : undefined; };
export function convert(country: "CA" | "AU", text: string, codes: Set<string>): Out {
  const [head, ...rows] = parseCsv(text.replace(/^\uFEFF/, "")); const col = (re: RegExp, need = true) => { const i = head.findIndex((h) => re.test(h)); if (i < 0 && need) throw new Error(`No column matches ${re}. Columns found: ${head.join(", ")}`); return i; }; const out: Out = {};
  if (country === "AU") { const c = col(/^code|anzsco/i), t = col(/title|occupation/i), w = col(/week/i), d = col(/date|period/i, false); for (const r of rows) { const code = r[c].replace(/\D/g, ""), wk = num(r[w]); if (codes.has(code) && wk) out[code] = { title: r[t], median: Math.round(wk * 52), date: r[d] || "see source" }; } return out; }
  const c = col(/^noc/i), t = col(/title.*eng|noc_title/i), region = col(/^er_code|economic.*code/i, false), name = col(/^er_name|region.*name/i, false), prov = col(/^prov/i), low = col(/low/i), med = col(/median/i), high = col(/high/i), date = col(/reference/i, false), annual = col(/annual/i, false);
  for (const r of rows) {
    const code = r[c].replace(/\D/g, "").padStart(5, "0"); const national = /^(nat|ca|can|canada)$/i.test(r[prov].trim()) || (region >= 0 && /^er0+$/i.test(r[region].trim())) || (name >= 0 && /^canada$/i.test(r[name].trim())); if (!national || !codes.has(code)) continue; const m = num(r[med]); if (!m) continue;
    // Most rows are hourly. The file flags the few that are already annual.
    const k = (annual >= 0 && /^(1|y|yes|true)$/i.test(r[annual].trim())) || m > 1000 ? 1 : 37.5 * 52, y = (x?: number) => (x ? Math.round((x * k) / 100) * 100 : undefined); out[code] = { title: r[t], low: y(num(r[low])), median: y(m)!, high: y(num(r[high])), date: (date >= 0 && r[date]) || "see source" };
  } return out;
}
if (process.argv[1]?.endsWith("import-wages.ts")) {
  const [, , country, file] = process.argv; if ((country !== "CA" && country !== "AU") || !file) { console.error("Usage: npx tsx scripts/import-wages.ts CA|AU file.csv"); process.exit(1); }
  const codes = new Set(CAREERS.map((c) => c.codes[country]).filter((x): x is string => !!x)); const out = convert(country, readFileSync(file, "utf8"), codes), n = Object.keys(out).length; if (!n) { console.error("No matching national rows were found, so nothing was changed. Check that this is the right file."); process.exit(1); }
  const path = `src/data/wages/${country.toLowerCase()}.json`; const old = JSON.parse(readFileSync(path, "utf8")); writeFileSync(path, `${JSON.stringify({ ...old, ...out }, null, 2)}\n`); console.log(`Loaded ${n} of ${codes.size} occupations into ${path}. Now run: npm run db:seed`);
}
