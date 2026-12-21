// Scraper for the Capampángan Dictionary (2018) — read-only.
// Caches each (letter,page) reply to disk so runs can resume.
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'http://210.213.69.3/dicciunariu/kapampangan/ButtonSearchpagination';
const CACHE = path.resolve('scripts/.cache');
const OUT = path.resolve('public/data');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const WORKERS = 6;

const totals = { A: 1048, B: 975, C: 1194, D: 613, E: 269, F: 224, G: 403, H: 179, I: 323, J: 52, K: 168, L: 859, M: 684, N: 185, O: 114, P: 1067, Q: 17, R: 211, S: 1136, T: 1140, U: 205, V: 121, W: 50, X: 2, Y: 86, Z: 20 };

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', deg: '\u00b0', eacute: '\u00e9', iquest: '\u00bf' };

function unescapeHtml(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, e) ? ENTITIES[e] : m;
  });
}

// Strip tags, keep text and inner line breaks, collapse only horizontal runs.
function text(html) {
  let s = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '');
  s = unescapeHtml(s);
  s = s.replace(/\u00a0/g, ' ');
  s = s.replace(/[ \t\r\f\v]+/g, ' ');
  s = s.replace(/ *\n */g, '\n');
  s = s.replace(/\n{2,}/g, '\n');
  return s.trim();
}

function field(block, cls) {
  const re = new RegExp('<p class="' + cls + '">([\\s\\S]*?)(?=<p class="|$)', 'i');
  const m = block.match(re);
  if (!m) return null;
  return text(m[1]);
}

function parsePage(json) {
  const table = json.word_table || '';
  const out = [];
  const blocks = table.split('<tr class="trSearch">').slice(1);
  for (const b of blocks) {
    const label = (s) => s.replace(/^\s*(Word|Pronunciation|Part Of Speech|Definition|See Also|See also)\s*:\s*/i, '').trim();
    const word0 = field(b, 'word');
    if (!word0) continue;
    const word = label(word0);
    if (!word) continue;
    let pron = field(b, 'pronounciation') || '';
    let pos = field(b, 'partofspeech') || '';
    // remove the label leftovers the site embeds inside the <p>
    pos = label(pos);
    pron = label(pron);
    const defs = [];
    const defRe = /<p class="definition">([\s\S]*?)(?=<p class="|$)/gi;
    let dm;
    while ((dm = defRe.exec(b)) !== null) {
      let t = text(dm[1]).replace(/^\s*:\s*/, '');
      t = t.replace(/^Definition\s*:\s*/i, '').trim();
      if (t) defs.push(t);
    }
    const see = label(field(b, 'seealso') || '');
    out.push({
      word: word.replace(/\s+/g, ' ').trim(),
      pronunciation: pron,
      part_of_speech: pos,
      definitions: defs,
      see_also: see,
    });
  }
  return out;
}

async function getPage(letter, page) {
  const dir = path.join(CACHE, letter);
  const file = path.join(dir, String(page) + '.json');
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw);
  } catch {}
  let lastErr;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const res = await fetch(`${BASE}/${page}?word=${letter}`, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const body = await res.text();
      const json = JSON.parse(body);
      if (!json.word_table) throw new Error('no word_table');
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(file, JSON.stringify({ word_table: json.word_table }));
      return json;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw new Error(`${letter} page ${page}: ${lastErr && lastErr.message}`);
}

async function runLetter(letter) {
  const total = totals[letter];
  const pages = Math.ceil(total / 10);
  const jobs = [];
  for (let p = 1; p <= pages; p++) jobs.push(p);
  const results = new Map();
  let idx = 0;
  let done = 0;
  const workers = Array.from({ length: WORKERS }, async () => {
    while (idx < jobs.length) {
      const p = jobs[idx++];
      const json = await getPage(letter, p);
      results.set(p, parsePage(json));
      done++;
      if (done % 25 === 0) console.log(`  ${letter} ${done}/${pages}`);
    }
  });
  await Promise.all(workers);
  const ordered = [];
  for (let p = 1; p <= pages; p++) ordered.push(...(results.get(p) || []));
  let declared = null;
  try {
    const first = await getPage(letter, 1);
    const m = first.word_table.match(/Total Search Result\(s\)\s*:\s*(\d+)/i);
    if (m) declared = Number(m[1]);
  } catch {}
  console.log(`${letter}: declared ${declared}, got ${ordered.length} raw entries, ${pages} pages`);
  if (declared !== null && ordered.length < declared) {
    console.log(`  WARNING ${letter}: short by ${declared - ordered.length}`);
  }
  return { letter, declared, raw: ordered.length, entries: ordered };
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  await fs.mkdir(CACHE, { recursive: true });
  const only = process.argv.slice(2).map((s) => s.toUpperCase());
  const letters = only.length ? only : LETTERS;
  const summary = [];
  for (const letter of letters) {
    console.log(`letter ${letter} ...`);
    const r = await runLetter(letter);
    summary.push(r);
    await fs.writeFile(path.join(CACHE, `${letter}.entries.json`), JSON.stringify(r.entries));
  }
  console.log('DONE', JSON.stringify(summary.map((r) => [r.letter, r.declared, r.raw])));
}

main().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
