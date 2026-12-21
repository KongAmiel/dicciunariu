// Counts the cross-reference words inside the printed definitions and shows
// which ones do not match an entry. Run: node scripts/report-xrefs.mjs
import fs from 'node:fs';
import { candidates } from '../src/xref.js';

const rows = JSON.parse(fs.readFileSync('public/data/kapampangan.json', 'utf8'));

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// The same headword index the app uses: Samson spelling and K spelling.
const index = new Map();
for (const row of rows) {
  for (const word of [row[3], row[10]]) {
    const n = norm(word);
    if (!n || index.has(n)) continue;
    index.set(n, { l: row[1], i: row[0] });
  }
}

// English words from the sentence around a pointer. They are not targets.
const ENGLISH = new Set(
  (
    'a an the of in on at to for and or is are was were be been being by with from this that these those ' +
    'as it its his her their them they he she we you your our i not no nor but if so then than there here ' +
    'art chapter chap page see also grammar review note tag sp coll etc var syn cf one two'
  ).split(' ')
);

let mentions = 0;
let linked = 0;
const missing = new Map();
const examples = new Map();

for (const row of rows) {
  for (const def of row[6] || []) {
    for (const c of candidates(def)) {
      mentions += 1;
      if (index.has(norm(c.word))) {
        linked += 1;
        continue;
      }
      const key = c.word.toLowerCase();
      // The top list uses the one-word pointers only. Words inside a Syn.
      // phrase are often English or grammar words, not pointers.
      if (c.kind !== 'pointer' || key.length < 3 || ENGLISH.has(key)) continue;
      missing.set(key, (missing.get(key) || 0) + 1);
      if (!examples.has(key)) examples.set(key, row[3]);
    }
  }
}

const top = [...missing.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20);

console.log(`entries ${rows.length}`);
console.log(`mentions ${mentions}`);
console.log(`linked ${linked}`);
console.log(`not found ${mentions - linked}`);
console.log('top 20 not found (one-word pointers only):');
for (const [word, n] of top) console.log(`  ${word}\t${n}\tin: ${examples.get(word)}`);
