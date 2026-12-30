// Builds public/data/kapampangan-runtime.json from the full dictionary data.
// The app does not need definition_raw at runtime; dropping it cuts the
// downloaded JSON by about 45% while public/data/kapampangan.json keeps the
// full source evidence.
import fs from 'node:fs';

const SRC = 'public/data/kapampangan.json';
const OUT = 'public/data/kapampangan-runtime.json';
const rows = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const lite = rows.map((r) => {
  if (!Array.isArray(r)) return r;
  const c = r.slice();
  if (c.length > 12) c[12] = '';
  return c;
});
fs.writeFileSync(OUT, JSON.stringify(lite));

// Per-letter split (used for progressive loading / lighter first paint).
const byLetterDir = 'public/data/letters';
fs.rmSync(byLetterDir, { recursive: true, force: true });
fs.mkdirSync(byLetterDir, { recursive: true });
const byLetter = new Map();
for (const r of lite) {
  if (!Array.isArray(r)) continue;
  const l = String(r[1] || '').toUpperCase();
  if (!/^[A-Z]$/.test(l)) continue;
  if (!byLetter.has(l)) byLetter.set(l, []);
  byLetter.get(l).push(r);
}
for (const [l, rows] of byLetter) {
  fs.writeFileSync(`${byLetterDir}/${l}.json`, JSON.stringify(rows));
}

const a = fs.statSync(SRC).size;
const b = fs.statSync(OUT).size;
console.log(`runtime data ${(b / 1048576).toFixed(2)} MB (full ${(a / 1048576).toFixed(2)} MB), ${byLetter.size} letter files`);
