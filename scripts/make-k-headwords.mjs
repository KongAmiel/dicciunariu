// Builds the K-spelling headword for every entry of the dictionary.
//
// The Samson print spelling stays in field 3. Two fields are added:
//   [10] the K spelling
//   [11] 'native' or 'loan' (loan = Spanish loanword)
// The definitions (field 6) are copied and never changed.
//
// Run: node scripts/make-k-headwords.mjs
import fs from 'node:fs';

const SRC = 'public/data/kapampangan.json';
const BACKUP = 'data/kapampangan.samson-backup.json';
const REVIEW = 'k-headwords-review.csv';

// Names that keep their spelling: people, towns, places.
const PROPER = new Set([
  'aquino', 'aguinaldo', 'malaquias', 'capitan tiago', 'quijote', 'quiapo',
  'paniqui', 'macabebe', 'malacañan', 'candaba', 'cabambangan', 'capalangan',
  'baculud', 'tabuyuc', 'cebu', 'lucena', 'mexico', 'africa', 'salamanca',
  'bicol', 'bulacan', 'agtaca', 'arayat', 'mayon', 'carmelo', 'calvario',
  'ambrocio', 'atanacio', 'lucas', 'lucia', 'monica', 'carlos borromeo',
  'juan bosco', 'juan crisostomo', 'juan damasceno', 'francisco javier',
  'isaac', 'melkisedec', 'carlomagno', 'quirungut',
  // First names of the entries above that carry a comma and a title.
  'capitan', 'carlos', 'juan', 'francisco',
]);

const isVowel = (c) => /[eiEI]/.test(c) || /[éÉíÍ]/.test(c);

// The spelling rules, applied in the order the owner gave.
export function kForm(word) {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    const lc = c.toLowerCase();
    const n1 = word[i + 1];
    const n2 = word[i + 2];
    if (lc === 'q' && (n1 === 'u' || n1 === 'U') && n2 && isVowel(n2)) {
      out += c === 'Q' ? 'K' : 'k';
      i += 1; // drop the u
      continue;
    }
    if (lc === 'g' && (n1 === 'u' || n1 === 'U') && n2 && isVowel(n2)) {
      out += c; // the u is dropped
      i += 1;
      continue;
    }
    if (lc === 'c') {
      if (n1 && isVowel(n1)) out += c === 'C' ? 'S' : 's';
      else out += c === 'C' ? 'K' : 'k';
      continue;
    }
    out += c;
  }
  return out;
}

function stripAccents(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isProper(word) {
  const first = stripAccents(word.trim().split(/[,\s]/)[0]).toLowerCase();
  return PROPER.has(first);
}

function isLoan(word, source) {
  if (/(^|[\s.,;])Sp(?![a-z])/i.test(source || '')) return true;
  // Owner rule (2026-12-28): loanwords never change spelling. Detect entries
  // whose definition opens with an origin tag (Ital., Eng., Mex., Sp., ...).
  if (/^\s*\(\s*(?:fr\.\s*)?(?:Sp|Span|Spanish|Ital|Italian|Eng|English|Fr|French|Mex|Mexican|Chin|Chinese|Jap|Japanese|Ger|German|Latin|Arabic|Sanskrit|Malay|Amer|American|Port|Portuguese|Dutch|Greek|Hebrew|Tag|Tagalog|Fil|Filipino)\b/i.test(source || '')) return true;
  const n = stripAccents(word).toLowerCase();
  return /(cion|dad|mente|encia|ico)$/.test(n);
}

const raw = fs.readFileSync(SRC, 'utf8');
const rows = JSON.parse(raw);
// Never overwrite the first backup with converted data on a second run.
if (!fs.existsSync(BACKUP)) fs.writeFileSync(BACKUP, raw);

const changed = [];
let native = 0;
let loan = 0;
const kSeen = new Map(); // normalized k -> [ord]
const origSeen = new Map(); // normalized original -> [ord]

for (const row of rows) {
  if (!Array.isArray(row)) continue;
  const orig = String(row[3] || '');
  const normOrig = stripAccents(orig).toLowerCase();
  if (!origSeen.has(normOrig)) origSeen.set(normOrig, []);
  origSeen.get(normOrig).push(row[0]);
}

const special = { nengcayi: { w: 'neng cayi', k: 'neng kayi' } };

for (const row of rows) {
  if (!Array.isArray(row)) continue;
  let orig = String(row[3] || '');
  let k;
  if (special[orig]) {
    const sp = special[orig];
    row[3] = sp.w;
    orig = sp.w;
    k = sp.k;
  } else if (isProper(orig)) {
    k = orig;
  } else {
    k = kForm(orig);
  }
  const defsText = Array.isArray(row[6]) ? row[6].join(' ') : String(row[6] || '');
  const loanEntry = isLoan(orig, (row[9] || '') + ' ' + defsText);
  row[10] = k;
  row[11] = loanEntry ? 'loan' : 'native';
  const nk = stripAccents(k).toLowerCase();
  if (!kSeen.has(nk)) kSeen.set(nk, []);
  kSeen.get(nk).push(row[0]);
  if (k !== orig) {
    changed.push({ row, orig, k, loanEntry });
    if (loanEntry) loan += 1;
    else native += 1;
  }
}

const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const lines = ['ord,letter,samson,k,shown_on_top,alternate,type,duplicate,suspicious'];
let duplicateCount = 0;
let suspiciousCount = 0;
const duplicateEntries = [];

for (const { row, orig, k, loanEntry } of changed) {
  const shown = loanEntry ? orig : k;
  const alt = loanEntry ? k : orig;
  const nk = stripAccents(k).toLowerCase();
  const sameK = (kSeen.get(nk) || []).filter((o) => o !== row[0]).length > 0;
  const hitsOrig = (origSeen.get(nk) || []).some((o) => o !== row[0]);
  const dup = sameK || hitsOrig;
  const flags = [];
  if (/\s/.test(k)) flags.push('space');
  if (/[A-Z]/.test(k) && /[a-z]/.test(k)) flags.push('mixed case');
  if (/^[A-Z0-9]+$/.test(k) && /[a-z]/.test(orig)) flags.push('all caps');
  if (dup) flags.push('duplicate');
  if (flags.includes('duplicate')) duplicateCount += 1;
  if (flags.length) suspiciousCount += 1;
  if (dup) duplicateEntries.push(`${row[0]} ${orig} -> ${k}`);
  lines.push(
    [row[0], row[1], orig, k, shown, alt, loanEntry ? 'loan' : 'native', dup ? 'yes' : 'no', flags.join('; ')]
      .map(esc)
      .join(',')
  );
}

fs.writeFileSync(REVIEW, lines.join('\n') + '\n');

// Only the two added fields and the one headword fix change the file.
fs.writeFileSync(SRC, JSON.stringify(rows));

console.log(`entries ${rows.length}`);
console.log(`changed ${changed.length}: native ${native}, loan ${loan}`);
console.log(`duplicates ${duplicateCount}`);
console.log(`suspicious ${suspiciousCount}`);
console.log('duplicate list:');
for (const d of duplicateEntries) console.log('  ' + d);
