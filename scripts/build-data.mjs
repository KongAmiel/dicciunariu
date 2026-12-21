// Turns the cached scrape into static data files.
import fs from 'node:fs/promises';
import path from 'node:path';

const CACHE = path.resolve('scripts/.cache');
const OUT = path.resolve('public/data');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const merged = new Map(); // key: lowercase headword
const order = [];
let raw = 0;
let dropped = 0;

for (const letter of LETTERS) {
  let entries;
  try {
    entries = JSON.parse(await fs.readFile(path.join(CACHE, `${letter}.entries.json`), 'utf8'));
  } catch {
    console.log(`missing cache for ${letter}`);
    continue;
  }
  for (const e of entries) {
    raw++;
    const w = (e.word || '').trim();
    if (!w) { dropped++; continue; }
    const hasDefs = e.definitions && e.definitions.length > 0;
    const see = (e.see_also || '').trim();
    if (!hasDefs && !see) { dropped++; continue; }
    const key = w.toLowerCase();
    const prev = merged.get(key);
    if (prev) {
      prev.d = prev.d.concat(e.definitions || []);
      if (!prev.p && e.pronunciation) prev.p = e.pronunciation;
      if (!prev.pos && e.part_of_speech) prev.pos = e.part_of_speech;
      if (see) prev.s = prev.s ? prev.s + ', ' + see : see;
      continue;
    }
    merged.set(key, {
      w,
      p: e.pronunciation || '',
      pos: e.part_of_speech || '',
      d: e.definitions || [],
      s: see,
      l: letter,
    });
    order.push(key);
  }
}

await fs.mkdir(OUT, { recursive: true });

const perLetter = {};
for (const letter of LETTERS) perLetter[letter] = [];

const headwords = [];
const indexLetters = [];
for (const key of order) {
  const e = merged.get(key);
  const arr = perLetter[e.l];
  const i = arr.length;
  arr.push({ w: e.w, p: e.p, pos: e.pos, d: e.d, s: e.s });
  headwords.push({ w: e.w, l: e.l, i, pos: e.pos });
}

let total = 0;
for (const letter of LETTERS) {
  const entries = perLetter[letter];
  total += entries.length;
  indexLetters.push({ letter, count: entries.length });
  await fs.writeFile(path.join(OUT, `words-${letter}.json`), JSON.stringify({ letter, entries }));
}

await fs.writeFile(path.join(OUT, 'index.json'), JSON.stringify({ total, letters: indexLetters, generated: new Date().toISOString().slice(0, 10) }));
await fs.writeFile(path.join(OUT, 'headwords.json'), JSON.stringify(headwords));

console.log(`raw ${raw}, dropped ${dropped}, unique ${total}`);
console.log(indexLetters.map((l) => `${l.letter}${l.count}`).join(' '));
