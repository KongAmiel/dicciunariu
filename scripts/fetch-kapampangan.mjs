// Downloads the original Kapampangan–English entries once, at build time.
// Every entry is its own row: the app never merges entries by word.
// The app reads public/data/kapampangan.json and never talks to Supabase for it.
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://slucnsildiohslhixncq.supabase.co';
const KEY = 'sb_publishable_IWBr1e-rBVFSoa5ejCZoig_ty1Y8__o';
const TABLE = 'kp_entries';
const EXPECTED = 11345;
const PAGE = 1000;
const OUT = path.resolve('public/data/kapampangan.json');

const SELECT = 'ord,letter,page,word,pronunciation,part_of_speech,definitions,see_also';

function text(v) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
}

async function fetchPage(offset) {
  const url =
    `${BASE}/rest/v1/${TABLE}?select=${SELECT}&order=ord&limit=${PAGE}&offset=${offset}`;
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

const rows = [];
let offset = 0;
for (;;) {
  const page = await fetchPage(offset);
  rows.push(...page);
  process.stdout.write(`fetched ${rows.length}\r`);
  if (page.length < PAGE) break;
  offset += PAGE;
}

if (rows.length !== EXPECTED) {
  console.error(`\nExpected ${EXPECTED} rows, got ${rows.length}. Nothing written.`);
  process.exit(1);
}

// [ord, letter, page, word, pronunciation, part_of_speech, definitions, see_also]
const out = [];
for (const r of rows) {
  const ord = Number(r.ord);
  const word = text(r.word);
  if (!Number.isFinite(ord) || !word) {
    console.error(`\nRow ${r.ord} has no word. Nothing written.`);
    process.exit(1);
  }
  const defs = Array.isArray(r.definitions)
    ? r.definitions.map(text).filter(Boolean)
    : [text(r.definitions)].filter(Boolean);
  out.push([
    ord,
    text(r.letter).toUpperCase(),
    Number(r.page),
    word,
    text(r.pronunciation),
    text(r.part_of_speech),
    defs,
    text(r.see_also),
  ]);
}

// Keep the printed order, so browse and word pages match the original.
out.sort((a, b) => a[0] - b[0]);

await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, JSON.stringify(out));
const bytes = (await fs.stat(OUT)).size;
const perLetter = new Map();
for (const row of out) perLetter.set(row[1], (perLetter.get(row[1]) || 0) + 1);
const counts = [...perLetter.entries()].map(([l, n]) => `${l} ${n}`).join(', ');
console.log(`\nwrote ${out.length} entries to ${path.relative(process.cwd(), OUT)} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(counts);
