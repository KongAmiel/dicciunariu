// Downloads the Bergano Spanish–Kapampangan entries once, at build time.
// The app never talks to Supabase for this data: it reads public/data/bergano.json.
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://slucnsildiohslhixncq.supabase.co';
const KEY = 'sb_publishable_IWBr1e-rBVFSoa5ejCZoig_ty1Y8__o';
const TABLE = 'bergano_entries';
const EXPECTED = 9989;
const PAGE = 1000;
const OUT = path.resolve('public/data/bergano.json');

function cleanSpanish(s) {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  t = t.replace(/\.$/, '').trim();
  return t;
}

function cleanKapampangan(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

async function fetchPage(offset) {
  const url =
    `${BASE}/rest/v1/${TABLE}` +
    `?select=page,spanish,kapampangan&order=id&limit=${PAGE}&offset=${offset}`;
  const res = await fetch(url, {
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`Supabase returned ${res.status} at offset ${offset}: ${await res.text()}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected response at offset ' + offset);
  return rows;
}

const out = [];
let offset = 0;
for (;;) {
  const rows = await fetchPage(offset);
  for (const r of rows) {
    const page = Number(r.page);
    const es = cleanSpanish(r.spanish);
    const kp = cleanKapampangan(r.kapampangan);
    if (!Number.isFinite(page) || !es) continue;
    out.push([page, es, kp]);
  }
  process.stdout.write(`fetched ${out.length}\r`);
  if (rows.length < PAGE) break;
  offset += PAGE;
}

if (out.length !== EXPECTED) {
  console.error(`\nExpected ${EXPECTED} rows, got ${out.length}. Nothing written.`);
  process.exit(1);
}

await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, JSON.stringify(out));
const bytes = (await fs.stat(OUT)).size;
console.log(`\nwrote ${out.length} rows to ${path.relative(process.cwd(), OUT)} (${(bytes / 1024).toFixed(0)} KB)`);
