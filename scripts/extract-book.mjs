// Builds the dictionary data from the text of the printed book.
//
//   node scripts/extract-book.mjs            write public/data/kapampangan.json
//   node scripts/extract-book.mjs --report   also print counts and samples
//
// Input:  data/source/samson/book_part01.txt ... book_part06.txt (see
//         scripts/pdf-to-text.mjs). A line with a 6-space indent starts an entry;
//         a line at column 0 continues the entry before it.
// Output: public/data/kapampangan.json, the same tuple list the app already
//         loads: [ord, letter, page, word, pronunciation, pos, defs, see,
//         variantHeadwords, origin]
//         The app reads the first eight fields. Fields 8 and 9 carry the other
//         headwords printed after ", or" and the language note in brackets.
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('data/source/samson');
const OUT = path.resolve('public/data/kapampangan.json');
const FIRST_PAGE = 11;
const LAST_PAGE = 832;
const POS_RE = /\s(n|v|adj|adv|vi|vt|nv|ft|interj|pron|prep|conj|num|part|pref|suff|idiom|aril|article|demon|coll|pl|sing|abbrev)[.,]+(?=\s|$)/i;
// The book often writes the part of speech as a word: "alab. active verb, mamalab..."
const POS_WORD_RE = /^(active verb|intransitive verb|transitive verb|interrogative particle|frequentative( verb)?|verb|noun|adjective|adverb|interjection|pronoun|prefix|suffix|particle|idiom|conjunction|preposition)\b\s*[,.]?\s*/i;
// A few printed forms the plain list does not cover.
function normalizePos(text) {
  return text
    .replace(/\binter\]\./gi, 'interj.')
    .replace(/\bv\.t\./gi, 'vt.')
    .replace(/\bv\.i\./gi, 'vi.')
    .replace(/\bn\.\/adj\./gi, 'n.')
    .replace(/\badj\.\/n\./gi, 'adj.')
    .replace(/\bcoll,/gi, 'coll.')
    .replace(/\binterj\.\/voc\./gi, 'interj.')
    .replace(/\bad\]/gi, 'adj.')
    .replace(/\b(n|v|adj|adv|vt|vi|nv|ft)\s+\./gi, '$1.')
    .replace(/\babb\./gi, 'abbrev.');
}
const POS_ACCEPT = new Set(['n', 'v', 'adj', 'adv', 'vi', 'vt', 'nv', 'ft', 'interj', 'pron', 'prep', 'conj', 'num', 'part', 'pref', 'suff', 'idiom', 'aril', 'article', 'demon']);
const LOW_START = /^(the|of|and|to|in|a|an|with|or|that|this|his|her|its|for|by|on|at|from|as|but|when|which|who|they|it|is|are|was|were|be)\b/i;

function readParts() {
  const files = fs
    .readdirSync(SRC)
    .filter((f) => /^book_part\d+\.txt$/.test(f))
    .sort();
  if (!files.length) throw new Error('no book_part*.txt in ' + SRC);
  let page = 0;
  const lines = [];
  for (const f of files) {
    for (const raw of fs.readFileSync(path.join(SRC, f), 'utf8').split('\n')) {
      const m = raw.match(/^<<<PAGE (\d+)>>>$/);
      if (m) {
        page = Number(m[1]);
        continue;
      }
      if (!raw.trim()) continue;
      lines.push({ page, starts: raw.startsWith('      '), text: raw.trim() });
    }
  }
  return lines;
}

// Join the physical lines of one entry. A hyphen at the end of a line that is
// followed by a lower-case word joins without a space.
function joinLines(lines) {
  let out = '';
  for (const l of lines) {
    if (!out) {
      out = l;
      continue;
    }
    if (/[A-Za-zÀ-ÿ]-$/.test(out) && /^[a-zà-ÿ]/.test(l)) out += l;
    else out += ' ' + l;
  }
  // The PDF text layer sometimes runs two words together: "SeeAtis".
  return out.replace(/\s+/g, ' ').replace(/(^|[\s(])See(?=[A-ZÀ-Þ])/g, '$1See ').trim();
}

// "(Sp. almohaza)", "(Eng.)", "(Tag. abakó.)" are language notes. "(1933- )"
// and "(in acct)" are not.
const ORIGIN_RE = /^(sp|eng|tag|lat|ar|fr|ger|gr|heb|chi|jap|ilk|pil|it|port|mal|skt|ch)\.?(\s|,|$)/i;
function isOrigin(s) {
  return ORIGIN_RE.test(s.trim());
}

// The PDF text layer prints some accented vowels as "|": bidb|d is bidbíd,
// s|puc is sipuc, bab|L is babâ. The pair "|L" is one letter, â.
function fixPipe(word) {
  const fixed = word.replace(/\|L/g, 'â').replace(/\|/g, 'i');
  // "ap l|t" is one word split by a kerning gap: aplit.
  const two = fixed.match(/^([a-z]{1,4}) ([a-z]{1,4})$/i);
  return two ? two[1] + two[2] : fixed;
}

function parseEntry(rawText, page) {
  const text = normalizePos(rawText);
  // Two ways the book marks the part of speech:
  //  "abang. adj. lying in wait"       an abbreviation after the headword
  //  "alab. active verb, mamalab"      the word itself, right after the headword
  // Take whichever comes first.
  let at = -1;
  let used = 0;
  let pos = '';
  const m = text.match(POS_RE);
  if (m && POS_ACCEPT.has(m[1].toLowerCase())) {
    at = m.index;
    used = m[0].length;
    pos = m[1].toLowerCase() + '.';
  }
  // The word form comes right after the headword, but the language note may sit
  // between them: "larga. (Sp.) active verb, lalarga...".
  const dot = text.match(/^(\S.*?)\.\s+(.*)$/s);
  if (dot) {
    const off = dot[0].length - dot[2].length;
    const tail = dot[2];
    let skip = 0;
    for (;;) {
      const p = tail.slice(skip).match(/^\([^()]*\)\s*/);
      if (!p) break;
      skip += p[0].length;
    }
    const wm = tail.slice(skip).match(POS_WORD_RE);
    const cand = off + skip;
    if (wm && (at === -1 || cand < at)) {
      at = cand;
      used = wm[0].length;
      pos = wm[1].toLowerCase();
    }
  }

  let headText;
  let def;
  if (at !== -1) {
    headText = text.slice(0, at).trim();
    def = text.slice(at + used).trim();
  } else {
    // No part of speech printed. Cut the headword from its text in the ways the
    // book writes it: "word. text", "word, variant of x", "word See x".
    const variant = text.match(/^(\S[^,]*?),\s*((?:var\.?|variant|syn\.?|synonym)\b.*)$/i);
    const see = text.match(/^(\S.*?)\s+See\s+(.*)$/);
    const first = text.match(/^(\S.*?)(?:[.!?])\s+(.*)$/s);
    if (variant) {
      headText = variant[1].trim();
      def = variant[2].trim();
    } else if (see) {
      headText = see[1].trim();
      def = 'See ' + see[2].trim();
    } else if (first) {
      headText = first[1].trim();
      def = first[2].trim();
    } else {
      headText = text.trim();
      def = '';
    }
  }

  // A sense separator inside the head means the headword ended before it.
  const bar = headText.search(/\s\|/);
  if (bar !== -1) {
    def = (headText.slice(bar).replace(/^[\s|]+/, '') + ' ' + def).trim();
    headText = headText.slice(0, bar).trim();
  }
  // "si-, a particle or prefix, ...": the note is not part of the headword.
  const note = headText.match(/^(\S[^,]*?),\s*(a particle|a prefix|a suffix)\b(.*)$/i);
  if (note) {
    headText = note[1].trim();
    def = (note[2] + note[3] + ' ' + def).trim();
  }

  // Origins sit at the end of the head, in brackets: (Sp. almohaza), (Eng.) (Tag. abakó.)
  const origins = [];
  let head = headText;
  for (;;) {
    const p = head.match(/\(([^()]*)\)\s*$/);
    if (!p || !isOrigin(p[1])) break;
    origins.unshift(p[1].trim());
    head = head.slice(0, p.index).trim();
  }

  // "yango. See ango" and "platero. (Sp.) n, ...": the language note may sit
  // at the start of the definition instead of the end of the head.
  for (;;) {
    const p = def.match(/^\(([^()]*)\)\s*/);
    if (!p || !isOrigin(p[1])) break;
    origins.push(p[1].trim());
    def = def.slice(p[0].length).trim();
  }
  def = def.replace(/^[,;:]\s*/, '');

  const heads = head
    .split(/,\s*or\s+|;\s*|\.\s*or,?\s+|\s+or\s+/i)
    .map((s) => s.replace(/^[,;\s]+|[,;\s]+$/g, '').replace(/\.$/, '').trim())
    .filter(Boolean);

  // A headword is one short word group. Anything after a full stop is text.
  let first = (heads[0] || '').replace(/\s*\|+\s*$/, '').trim();
  const extra = [];
  const stop = first.match(/^(.*?)\.\s+(.*)$/s);
  if (stop) {
    first = stop[1].trim();
    extra.push(stop[2].trim());
  }
  const variant = first.match(/^(.*?),\s*(?:var\.?|variant)\s*,?\s*(.*)$/i);
  if (variant) {
    first = variant[1].trim();
    if (variant[2]) heads.push(variant[2].trim());
  }
  if (extra.length) def = (extra.join(' ') + ' ' + def).trim();
  // "Minaral, or Menaral, the future is Maral...": the text after the second
  // headword is the definition, not another headword.
  if (!def && heads.length > 1) {
    def = heads.slice(1).join(', ');
    heads.length = 1;
  }

  return {
    w: fixPipe(first),
    variants: heads.slice(1),
    origin: origins.join(' '),
    pos,
    def,
    page,
  };
}

// A paragraph that starts mid-sentence, has no part of speech, or has a very
// short definition is counted as broken.
function brokenReason(e) {
  if (!e.w) return 'no headword';
  if (e.w.split(/\s+/).length >= 4 || e.w.length > 42) return 'paragraph starts mid-sentence (merged entry)';
  if (!e.def) return e.pos ? 'no definition' : 'cross-reference only';
  if (e.def.length < 10) return 'definition under 10 characters';
  if (/^[,;:]/.test(e.def)) return 'definition starts with punctuation';
  if (!e.pos && /^(see|cf\.|variant of|synonym of|syn\.)/i.test(e.def)) return ''; // printed cross-reference, no POS by design
  if (!e.pos) return 'no part of speech';
  return '';
}

const lines = readParts();
const raw = [];
let current = null;
for (const line of lines) {
  if (line.page < FIRST_PAGE || line.page > LAST_PAGE) continue;
  if (line.starts || !current) {
    if (current) raw.push(current);
    current = { page: line.page, lines: [line.text] };
  } else {
    current.lines.push(line.text);
  }
}
if (current) raw.push(current);

const DUMP = (process.argv.find((a) => a.startsWith('--dump=')) || '').slice(7);

const entries = [];
for (const r of raw) {
  const text = joinLines(r.lines);
  if (DUMP && text.includes(DUMP)) console.log('RAW', r.page, JSON.stringify(text.slice(0, 400)));
  const e = parseEntry(text, r.page);
  // Some paragraphs inside one entry are printed with the same indent as an
  // entry ("Mi with an, Miabuluran. P. 2...", "3. piabacan..."). When such a
  // paragraph has no short headword, it is a continuation of the entry above.
  // A paragraph with no headword text and no part of speech is prose from a
  // letter introduction, not an entry.
  if (!e.def && !e.pos) continue;
  const looksMerged = e.w.split(/\s+/).length >= 4 || e.w.length > 42;
  if (looksMerged && entries.length) {
    const prev = entries[entries.length - 1];
    prev.def = (prev.def ? prev.def + ' ' : '') + text;
    continue;
  }
  entries.push(e);
}

// Keep the printed order, number the entries, and put each under its letter.
const NORMAL = { Ñ: 'N' };
const rows = [];
const stats = { total: 0, perLetter: {}, broken: [], noPos: 0 };
let ord = 0;
for (const e of entries) {
  if (!e.w) continue;
  const first = e.w.normalize('NFC').charAt(0).toUpperCase();
  const letter = NORMAL[first] || (/[A-Z]/.test(first) ? first : '');
  if (!letter) continue;
  ord++;
  const row = [ord, letter, e.page, e.w, '', e.pos, e.def ? [e.def] : [], '', e.variants.join(', '), e.origin];
  rows.push(row);
  stats.perLetter[letter] = (stats.perLetter[letter] || 0) + 1;
  const why = brokenReason(e);
  if (why) stats.broken.push({ ...e, why });
  if (!e.pos) stats.noPos++;
}
stats.total = rows.length;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(rows));
console.log(`wrote ${OUT}: ${stats.total} entries, ${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB`);

if (process.argv.includes('--report')) {
  const letters = Object.keys(stats.perLetter).sort();
  console.log('per letter:', letters.map((l) => `${l}${stats.perLetter[l]}`).join(' '));
  console.log('broken:', stats.broken.length, `(${((stats.broken.length / stats.total) * 100).toFixed(1)}%)`);
  const byWhy = {};
  for (const b of stats.broken) byWhy[b.why] = (byWhy[b.why] || 0) + 1;
  console.log('broken reasons:', byWhy);
  for (const want of ['abang', 'alac', 'almon', 'salacut', 'zona']) {
    const hit = entries.filter((e) => e.w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === want);
    console.log(`\n--- ${want} (${hit.length})`);
    for (const e of hit.slice(0, 4)) console.log(JSON.stringify({ w: e.w, variants: e.variants, origin: e.origin, pos: e.pos, page: e.page, def: e.def.slice(0, 220) }));
  }
  console.log('\n--- first 5 broken');
  for (const b of stats.broken.slice(0, 5)) console.log(JSON.stringify({ w: b.w, pos: b.pos, why: b.why, page: b.page, def: b.def.slice(0, 120) }));
  // Random broken samples spread over the book.
  console.log('\n--- spread of broken');
  for (const i of [0, 25, 50, 75, 99].map((p) => Math.floor((stats.broken.length * p) / 100))) {
    const b = stats.broken[i];
    if (b) console.log(JSON.stringify({ w: b.w, why: b.why, page: b.page, def: b.def.slice(0, 100) }));
  }
}
