// Convert the Kapampangan words inside every dictionary definition to
// K-orthography, using the same spelling rules as the K headwords.
//
// The Samson 2011 definition is kept in field 12 of each row
// (definition_raw). Field 6 is the displayed definition. The English text is
// never changed. A word that is English, or that cannot be checked against a
// headword or root in this data, is left as printed and goes to the review
// CSV for the owner.
//
// Run:
//   node scripts/convert-definitions.mjs            convert and write files
//   node scripts/convert-definitions.mjs --dry-run  report only, write nothing
//   node scripts/convert-definitions.mjs --revert   restore field 6 from field 12
//
// The English word list in data/english-words.txt is the part of the public
// dwyl/english-words list (words_alpha.txt) that occurs in these definitions.
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'public/data/kapampangan.json';
const BACKUP = 'data/kapampangan.pre-k-definitions.json';
const ENGLISH = 'data/english-words.txt';
const REVIEW = 'k-definitions-review.csv';

const DRY_RUN = process.argv.includes('--dry-run');
const REVERT = process.argv.includes('--revert');

const WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’\-][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;
const TARGET_RE = /[cCqQ]|g[uU][eiEI]/;
const TOKEN_SPLIT_RE = /(['’\-])/;
// Also look at giu/gio forms: the owner confirmed palagiuan -> palagyuan,
// and the other giu/gio forms go to the review list instead of being ignored.
const LOOK_RE = /[cCqQ]|g[uU][eiEI]|gi[ou]/i;

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const isVowel = (c) => /[eiEI]/.test(c) || /[éÉíÍ]/.test(c);

// Same spelling rules the site already uses for headwords (scripts/make-k-headwords.mjs).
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

// Names that keep their spelling: people, towns, places (same list as the K
// headword script, plus place names that occur in the definitions).
const PROPER_NAMES = [
  'aquino', 'aguinaldo', 'malaquias', 'capitan tiago', 'quijote', 'quiapo',
  'paniqui', 'macabebe', 'malacañan', 'malacañang', 'candaba', 'cabambangan',
  'capalangan', 'baculud', 'tabuyuc', 'cebu', 'lucena', 'mexico', 'africa',
  'salamanca', 'bicol', 'bulacan', 'agtaca', 'arayat', 'mayon', 'carmelo',
  'calvario', 'ambrocio', 'atanacio', 'lucas', 'lucia', 'monica',
  'carlos borromeo', 'juan bosco', 'juan crisostomo', 'juan damasceno',
  'francisco javier', 'isaac', 'melkisedec', 'carlomagno', 'quirungut',
  'capitan', 'carlos', 'juan', 'francisco', 'bacolor', 'porac', 'quezon',
  'mabalacat', 'cotabato', 'ecija', 'ilocos', 'llocos', 'cavite',
  'san fernando', 'angeles', 'guagua', 'lubao', 'floridablanca', 'sasmuan',
  'masantol', 'minalin', 'santo tomas', 'apalit', 'macabebe', 'masantol',
];
const PROPER = new Set();
for (const name of PROPER_NAMES) {
  PROPER.add(norm(name));
  for (const part of norm(name).split(/\s+/)) if (part.length > 1) PROPER.add(part);
}

// The owner confirmed these forms by name. They must convert as given.
const SPECIALS = {
  tutuclu: 'tutuklu',
  tinuclu: 'tinuklu',
  tuclu: 'tuklu',
  manuclu: 'manuklu',
  tucluan: 'tukluan',
  ticluan: 'tikluan',
  ticlo: 'tiklu',
  patuclu: 'patuklu',
  manucluan: 'manukluan',
  manucluanan: 'manukluanan',
  palagiuan: 'palagyuan',
  pangatuclu: 'pangatuklu',
};

function adaptCase(k, original) {
  if (original === original.toUpperCase() && /[A-Z]/.test(original)) return k.toUpperCase();
  if (/^[A-ZÀ-ÖØ-Þ]/.test(original)) return k[0].toUpperCase() + k.slice(1);
  return k;
}

function parseHeadwordItems(text) {
  const out = [];
  const s = String(text || '').replace(/\([^)]*\)/g, ' ');
  for (const item of s.split(/[,;]/)) {
    const t = item.trim().replace(/^['’\-]+|['’\-\.]+$/g, '');
    const words = [...t.matchAll(WORD_RE)].map((m) => m[0]);
    if (words.length === 1) out.push(words[0]);
  }
  return out;
}

// English dictionary word list (the subset that occurs in these definitions).
const ENGLISH_WORDS = new Set(
  fs
    .readFileSync(ENGLISH, 'utf8')
    .split(/\r?\n/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);

function isEnglish(word) {
  const parts = norm(word).split(/['’\-]/).filter(Boolean);
  if (!parts.length) return false;
  if (parts.length === 1 && parts[0].length <= 2) return false;
  return parts.every((p) => p.length <= 2 || ENGLISH_WORDS.has(p)) && parts.some((p) => ENGLISH_WORDS.has(p));
}

function needsLookup(word) {
  if (LOOK_RE.test(word)) return true;
  if (SPECIALS[norm(word)]) return true;
  if (/['’\-]/.test(word)) {
    return word.split(/['’\-]/).some((p) => p && (LOOK_RE.test(p) || SPECIALS[norm(p)]));
  }
  return false;
}

// Build the headword/root index. Each comma-separated Samson item is paired
// with its K item, so "icua" maps to "ikua", not to another K form on the row.
function buildExact(rows) {
  const exact = new Map();
  let conflicts = 0;
  for (const row of rows) {
    const ws = parseHeadwordItems(row[3]);
    const ks = parseHeadwordItems(row[10]);
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      let k = null;
      if (ks.length === ws.length) k = ks[i];
      else k = ks.find((x) => norm(x) === norm(w)) || ks[i] || ks[0] || null;
      if (!k) k = kForm(w);
      const n = norm(w);
      if (!exact.has(n)) exact.set(n, { samson: w, k, row });
      else if (norm(exact.get(n).k) !== norm(k)) conflicts += 1;
      const nk = norm(k);
      if (!exact.has(nk)) exact.set(nk, { samson: k, k, row, alreadyK: true });
    }
  }
  return { exact, conflicts };
}

// Root finder for reduplicated and affixed forms. It only says yes when the
// stripped form is a headword in the site data.
const PREFIXES = [
  'makapag', 'makipag', 'mipag', 'magpa', 'mangpa', 'manga', 'panga', 'maca',
  'maka', 'maki', 'miki', 'paki', 'mipa', 'mica', 'mika', 'kekatamu', 'kekayu',
  'karela', 'keka', 'kea', 'keya', 'kaku', 'kata', 'katamu', 'kayu', 'ke', 'man', 'pan',
  'mang', 'pang', 'mag', 'nag', 'pag', 'ipa', 'ika', 'ica', 'aka', 'aca', 'pica',
  'ma', 'na', 'pa', 'ka', 'ca', 'ta', 'da', 'ya', 'la', 'mi', 'pi', 'i',
];
const SUFFIXES = ['an', 'nan', 'uan', 'wan', 'yan', 'ng', 'in', 's'];
const CONSONANTS = 'tpksbdglmn';

function makeRootFinder(exact) {
  function rootOf(tok, depth = 0) {
    if (depth > 4) return null;
    if (exact.has(tok)) return tok;
    if (tok.length < 3) return null;
    // first-syllable reduplication: tu-tuclu, ta-talumpac, ma-mangan
    if (tok.length >= 4 && tok[0] === tok[2] && tok[1] === tok[3]) {
      const r = rootOf(tok.slice(2), depth + 1);
      if (r) return r;
    }
    // infix -in-, -um-, -im- after the first letter
    for (const inf of ['in', 'um', 'im']) {
      if (tok.length > inf.length + 2 && tok.slice(1, 1 + inf.length) === inf) {
        const r = rootOf(tok[0] + tok.slice(1 + inf.length), depth + 1);
        if (r) return r;
      }
    }
    for (const p of PREFIXES) {
      if (tok.length > p.length + 1 && tok.startsWith(p)) {
        const rest = tok.slice(p.length);
        let r = rootOf(rest, depth + 1);
        if (r) return r;
        // man- / mang- drop the first consonant of the root: man + tuclu ->
        // manuclu, man + talumpac -> manalumpac.
        if ((p.endsWith('n') || p.endsWith('ng')) && /^[aeiou]/.test(rest)) {
          for (const c of CONSONANTS) {
            r = rootOf(c + rest, depth + 1);
            if (r) return c + rest;
          }
        }
      }
    }
    for (const s of SUFFIXES) {
      if (tok.length > s.length + 2 && tok.endsWith(s)) {
        const r = rootOf(tok.slice(0, -s.length), depth + 1);
        if (r) return r;
      }
    }
    return null;
  }
  return rootOf;
}

function makeClassifier(rows) {
  const { exact, conflicts } = buildExact(rows);
  const rootOf = makeRootFinder(exact);

  function classifyWord(word) {
    const base = norm(word);
    if (base.length < 2) return { action: 'unchanged', why: 'short' };
    if (PROPER.has(base)) return { action: 'unchanged', why: 'proper' };
    if (SPECIALS[base]) return { action: 'convert', k: adaptCase(SPECIALS[base], word), why: 'owner-confirmed form' };

    const english = isEnglish(word);
    const entry = exact.get(base);

    if (entry) {
      if (english) return { action: 'ambiguous', why: 'also an English word', suggested: kForm(word) };
      // Already the K spelling (or a headword spelling that the headword table keeps).
      if (norm(entry.k) === base) return { action: 'unchanged', why: 'headword keeps this spelling' };
      const kf = kForm(word);
      let k;
      if (norm(kf) === norm(entry.k)) k = kf;
      else k = adaptCase(entry.k, word);
      if (k === word) return { action: 'unchanged', why: 'headword keeps this spelling' };
      return { action: 'convert', k, why: 'headword K spelling' };
    }

    // One- or two-letter tokens that are not headwords (cf, sq, cc, ch) are
    // abbreviations, not Kapampangan words.
    if (base.length <= 2) return { action: 'unchanged', why: 'short abbreviation' };

    const root = rootOf(base);

    if (english) {
      if (root && root.length >= 3) return { action: 'ambiguous', why: 'also an English word', suggested: kForm(word) };
      return { action: 'unchanged', why: 'english' };
    }

    if (root) {
      const rootEntry = exact.get(root);
      if (rootEntry) {
        // The root headword keeps its Samson spelling (a proper name, or a
        // spelling the headword table does not change). Do not change it.
        if (norm(rootEntry.k) === root && norm(kForm(rootEntry.samson)) !== root) {
          return { action: 'unchanged', why: 'root spelling is kept in the headword' };
        }
        // A derived form of a root whose K spelling is irregular is not
        // guessed; it goes to the owner's review list.
        if (norm(rootEntry.k) !== norm(kForm(rootEntry.samson)) && norm(rootEntry.k) !== root) {
          return { action: 'ambiguous', why: 'root has a special headword K spelling', suggested: kForm(word) };
        }
      }
      const k = kForm(word);
      if (k === word) return { action: 'unchanged', why: 'no K change' };
      return { action: 'convert', k, why: root === base ? 'headword K spelling' : 'derived from headword ' + root };
    }

    // The old form is not a headword, but its K form is a headword in the
    // data (for example quing -> king). That checks the form without guessing.
    const kf = kForm(word);
    const kfEntry = kf !== word ? exact.get(norm(kf)) : null;
    if (kfEntry && norm(kfEntry.k) === norm(kf)) {
      return { action: 'convert', k: kf, why: 'K form is a headword' };
    }

    return { action: 'unknown', why: 'not a known headword or root', suggested: kForm(word) };
  }

  return { exact, conflicts, rootOf, classifyWord };
}

function makeReview() {
  const map = new Map();
  return {
    map,
    add(word, reason, suggested, meta) {
      const key = norm(word);
      let rec = map.get(key);
      if (!rec) {
        rec = {
          word,
          occurrences: 0,
          entries: new Set(),
          reasons: new Map(),
          suggested: suggested || '',
          example: null,
        };
        map.set(key, rec);
      }
      rec.occurrences += 1;
      rec.entries.add(meta.ord);
      rec.reasons.set(reason, (rec.reasons.get(reason) || 0) + 1);
      if (!rec.example) rec.example = meta;
    },
  };
}

function makeConverter(classifier, review) {
  function convertText(text, meta) {
    const src = String(text || '');
    return src.replace(WORD_RE, (match) => {
      if (!needsLookup(match)) return match;
      return convertToken(match, meta, true);
    });
  }

  function convertToken(token, meta, outer) {
    const whole = classifier.classifyWord(token);
    if (whole.action === 'convert') return whole.k;
    if (whole.action === 'unchanged') return token;

    // Try each part of a hyphenated word or an apostrophe clitic.
    if (TOKEN_SPLIT_RE.test(token) || /['’\-]/.test(token)) {
      const parts = token.split(TOKEN_SPLIT_RE).filter((p) => p !== undefined && p !== '');
      let ok = true;
      const out = [];
      for (const part of parts) {
        if (/^['’\-]$/.test(part) || !needsLookup(part)) {
          out.push(part);
          continue;
        }
        const r = classifier.classifyWord(part);
        if (r.action === 'convert') out.push(r.k);
        else if (r.action === 'unchanged') out.push(part);
        else {
          ok = false;
          break;
        }
      }
      if (ok) return out.join('');
    }

    if (outer) {
      const snippet = meta.text
        ? meta.text.slice(Math.max(0, meta.offset - 45), meta.offset + token.length + 45).replace(/\s+/g, ' ').trim()
        : '';
      review.add(token, whole.why, whole.suggested || kForm(token), { ...meta, context: snippet });
    }
    return token;
  }

  return { convertText, convertToken };
}

function countOccurrences(text, term) {
  const re = new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
  return (String(text).match(re) || []).length;
}

function csvCell(v) {
  return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
}

export function run({ dryRun = false, revert = false } = {}) {
  const rawFile = fs.readFileSync(SRC, 'utf8');
  const rows = JSON.parse(rawFile);
  const before = {
    count: rows.length,
    ords: rows.map((r) => r[0]),
    nonDef: rows.map((r) => JSON.stringify([r[0], r[1], r[2], r[3], r[4], r[5], r[7], r[8], r[9], r[10], r[11]])),
    defs: rows.map((r) => (r[6] || []).slice()),
  };

  if (revert) {
    let restored = 0;
    for (const row of rows) {
      if (Array.isArray(row[12])) {
        row[6] = row[12].slice();
        restored += 1;
      }
    }
    if (!dryRun) fs.writeFileSync(SRC, JSON.stringify(rows));
    console.log(`reverted definitions for ${restored} entries`);
    return;
  }

  const classifier = makeClassifier(rows);
  const review = makeReview();
  const converter = makeConverter(classifier, review);

  let entriesChanged = 0;
  let defsChanged = 0;
  let tokenConversions = 0;
  const convertedWords = new Map(); // original token -> { k, count }
  let englishBefore = 0;
  let englishAfter = 0;
  const englishTerms = ['sentry box', 'convent', 'week', 'infinitive', 'transitive', 'passive'];

  for (const row of rows) {
    const rawDefs = Array.isArray(row[12]) ? row[12].slice() : (row[6] || []).slice();
    const nextDefs = rawDefs.map((d) => {
      const text = String(d || '');
      for (const term of englishTerms) englishBefore += countOccurrences(text, term);
      // Replace one token at a time so the review can record its location.
      let out = '';
      let last = 0;
      for (const m of text.matchAll(WORD_RE)) {
        const token = m[0];
        const offset = m.index || 0;
        out += text.slice(last, offset);
        if (!needsLookup(token)) {
          out += token;
        } else {
          const converted = converter.convertText(token, {
            ord: row[0],
            letter: row[1],
            headword: row[3],
            text,
            offset,
          });
          if (converted !== token) {
            tokenConversions += 1;
            const base = token;
            if (!convertedWords.has(base)) convertedWords.set(base, { k: converted, count: 0 });
            convertedWords.get(base).count += 1;
          }
          out += converted;
        }
        last = offset + token.length;
      }
      out += text.slice(last);
      for (const term of englishTerms) englishAfter += countOccurrences(out, term);
      return out;
    });
    const changed = nextDefs.some((d, i) => d !== rawDefs[i]);
    if (changed) {
      entriesChanged += 1;
      defsChanged += nextDefs.filter((d, i) => d !== rawDefs[i]).length;
    }
    row[6] = nextDefs;
    row[12] = rawDefs;
  }

  if (!revert && !fs.existsSync(BACKUP) && !dryRun) fs.writeFileSync(BACKUP, rawFile);

  // Review CSV (aggregate, sorted by count).
  const reviewRows = [...review.map.values()].sort(
    (a, b) => b.occurrences - a.occurrences || a.word.localeCompare(b.word)
  );
  const csv = [
    'word,occurrences,entries,reason,suggested_k,example_entry,example_headword,example_context',
    ...reviewRows.map((r) => {
      const reasons = [...r.reasons.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
      const reason = reasons.join('; ');
      const ex = r.example || {};
      const context = r.word ? ex.context || '' : '';
      return [
        r.word,
        r.occurrences,
        r.entries.size,
        reason,
        r.suggested,
        ex.ord ? 'entry ' + ex.ord : '',
        ex.headword || '',
        context,
      ]
        .map(csvCell)
        .join(',');
    }),
  ].join('\n') + '\n';

  // Counts for the report.
  const ambig = reviewRows.filter((r) => /English/.test([...r.reasons.keys()].join(' ')));
  const unknown = reviewRows.filter((r) => !/English/.test([...r.reasons.keys()].join(' ')));
  const sum = (list) => list.reduce((s, r) => s + r.occurrences, 0);

  // Checks: no entry lost, non-definition fields unchanged, English terms unchanged.
  const afterCount = rows.length;
  const afterOrds = rows.map((r) => r[0]);
  const afterNonDef = rows.map((r) =>
    JSON.stringify([r[0], r[1], r[2], r[3], r[4], r[5], r[7], r[8], r[9], r[10], r[11]])
  );
  const sameOrds = JSON.stringify(before.ords) === JSON.stringify(afterOrds);
  const sameNonDef = JSON.stringify(before.nonDef) === JSON.stringify(afterNonDef);
  const rawPreserved = rows.every((r, i) => JSON.stringify(r[12]) === JSON.stringify(before.defs[i]));
  if (!sameOrds) throw new Error('entry list changed');
  if (!sameNonDef) throw new Error('a field outside the definition changed');
  if (!rawPreserved) throw new Error('definition_raw does not equal the original definition');

  if (!dryRun) {
    fs.writeFileSync(REVIEW, csv);
    fs.writeFileSync(SRC, JSON.stringify(rows));
  }

  console.log(`entries ${rows.length} (before ${before.count}, after ${afterCount})`);
  console.log(`entries changed ${entriesChanged}; definitions changed ${defsChanged}`);
  console.log(`token occurrences converted ${tokenConversions}; distinct words converted ${convertedWords.size}`);
  console.log(`review words ${reviewRows.length}: ambiguous ${ambig.length} (${sum(ambig)} occurrences), unknown ${unknown.length} (${sum(unknown)} occurrences)`);
  console.log(`English terms checked (${englishTerms.join(', ')}): before ${englishBefore}, after ${englishAfter}`);
  console.log(`headword K conflicts ${classifier.conflicts}`);
  if (dryRun) {
    console.log('dry run: no files written');
  } else {
    console.log(`wrote ${SRC}`);
    console.log(`wrote ${REVIEW}`);
  }
  return { rows, reviewRows, entriesChanged, defsChanged, tokenConversions, convertedWords };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  run({ dryRun: DRY_RUN, revert: REVERT });
}
