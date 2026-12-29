// Static prerender for SEO: generates crawlable HTML for the home page, the
// A–Z letter pages and every /word/<slug> page into the built dist folder,
// plus sitemap.xml. The SPA script still loads and hydrates the page normally.
//
// Run after `vite build`:  node scripts/prerender.mjs dist-vercel
import fs from 'node:fs';
import path from 'node:path';
import { ipa } from '../src/g2p.js';

const ROOT = process.cwd();
const DIST = path.resolve(ROOT, process.argv[2] || 'dist-vercel');
const SITE = 'https://kapampangan.vercel.app';
const TODAY = new Date().toISOString().slice(0, 10);
const DATA_FILE = path.join(ROOT, 'public/data/kapampangan-runtime.json');

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slugFor = (word) => norm(String(word || '').trim()).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const isTaggedLoan = (defs) =>
  /^\(\s*(?:fr\.\s*)?(?:Sp|Span|Spanish|Ital|Italian|Eng|English|Fr|French|Mex|Mexican|Chin|Chinese|Jap|Japanese|Ger|German|Latin|Arabic|Sanskrit|Malay|Amer|American|Port|Portuguese|Dutch|Greek|Hebrew|Tag|Tagalog|Fil|Filipino)\b/i.test(defs || '');

async function loadEdits() {
  const map = new Map();
  try {
    const cfg = await import('../src/supabase-config.js');
    const base = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
    const key = String(cfg.SUPABASE_ANON_KEY || '');
    if (!base || !key) return map;
    const res = await fetch(base + '/rest/v1/word_edits?select=*&limit=5000', {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return map;
    const rows = await res.json();
    for (const e of rows || []) if (e && e.headword_key) map.set(String(e.headword_key), e);
    console.log('prerender edits loaded:', map.size);
  } catch (err) {
    console.warn('prerender edits skipped:', err && err.message ? err.message : err);
  }
  return map;
}

function topWord(hw, ed) {
  if (ed && ed.headword && String(ed.headword).trim()) return String(ed.headword).trim();
  if (hw.loan) {
    const k = hw.k || '';
    if (k && norm(k) === norm(hw.w)) return k;
    return hw.w;
  }
  return hw.k || hw.w;
}

function otherSpelling(hw, top) {
  const other = norm(top) === norm(hw.w) ? hw.k : hw.w;
  if (!other || norm(other) === norm(top)) return '';
  return other;
}

function injectHead(template, { title, desc, canonical, jsonld, extraMeta = '' }) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>');
  const descTag =
    '<meta name="description" content="' + esc(desc) + '" />\n' +
    '    <link rel="canonical" href="' + esc(canonical) + '" />\n' +
    '    <meta property="og:title" content="' + esc(title) + '" />\n' +
    '    <meta property="og:description" content="' + esc(desc) + '" />\n' +
    '    <meta property="og:url" content="' + esc(canonical) + '" />\n' +
    '    <meta property="og:type" content="website" />\n' +
    '    <meta name="twitter:card" content="summary" />\n' +
    extraMeta;
  if (/<meta name="description"[^>]*>/.test(html)) {
    html = html.replace(/<meta name="description"[^>]*>/, descTag);
  } else {
    html = html.replace('</title>', '</title>\n    ' + descTag);
  }
  if (jsonld) {
    const json = JSON.stringify(jsonld).replace(/</g, '\\u003c');
    html = html.replace('</head>', '    <script type="application/ld+json">' + json + '</script>\n  </head>');
  }
  return html;
}

function injectMain(template, inner) {
  return template.replace(/<main id="view"[^>]*>[\s\S]*?<\/main>/, '<main id="view" tabindex="-1">' + inner + '</main>');
}

function writePage(relPath, html) {
  const full = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
}

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const rows = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const edits = await loadEdits();

// Build entries + word groups exactly like src/data.js build()/groupFor().
const groups = new Map();
const bySlug = new Map();
const letters = new Map(); // letter -> [{ count }]
for (const t of rows) {
  if (!Array.isArray(t)) continue;
  const [ord, letter, page, word, pron, pos, defs, see] = t;
  const k = t[10] ? String(t[10]) : '';
  const l = String(letter || '').toUpperCase();
  const w = String(word || '');
  if (!w || !l) continue;
  const d = Array.isArray(defs) ? defs : [];
  const defsText = d.join(' ');
  const loan = t[11] === 'loan' || isTaggedLoan(defsText);
  const hw = { ord: Number(ord), l, w, k, loan, pos: String(pos || ''), p: String(pron || ''), d, see: String(see || '') };
  const key = l + '|' + w.toLowerCase();
  const ed = edits.get(key) || edits.get(key.toLowerCase()) || null;
  hw.display = topWord(hw, ed);
  hw.alt = otherSpelling(hw, hw.display);
  hw.defs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : d;
  hw.posFinal = (ed && ed.pos) || hw.pos;
  hw.ipa = (ed && ed.ipa) || ipa(hw.display, { loan: hw.loan });
  if (!letters.has(l)) letters.set(l, { letter: l, count: 0, groups: [] });
  letters.get(l).count += 1;
  const gkey = String(k || w).normalize('NFC').toLowerCase();
  let g = groups.get(gkey);
  if (!g) {
    let slug = slugFor(w) || 'word';
    if (bySlug.has(slug)) {
      let n = 2;
      while (bySlug.has(slug + '-' + n)) n++;
      slug = slug + '-' + n;
    }
    g = { key: gkey, slug, w, entries: [] };
    groups.set(gkey, g);
    bySlug.set(slug, g);
  }
  g.entries.push(hw);
}

for (const g of groups.values()) {
  g.letter = g.entries[0].l;
  const L = letters.get(g.letter);
  if (L) L.groups.push(g);
}
for (const L of letters.values()) {
  L.groups.sort((a, b) => a.entries[0].display.localeCompare(b.entries[0].display, 'en', { sensitivity: 'base' }));
}

// ---------- home page ----------
const letterLinks = [...letters.values()]
  .sort((a, b) => a.letter.localeCompare(b.letter))
  .map((x) => '<a href="/letter/' + x.letter + '"><b>' + esc(x.letter) + '</b> <small>' + x.count + '</small></a>')
  .join(' ');
const sampleSlugs = ['a-a', 'ab', 'asa', 'dios', 'tau', 'salamat', 'kampul', 'kamas', 'kanlas', 'karat', 'gerillia'].map((s) => bySlug.get(s)).filter(Boolean);
const sampleWords = sampleSlugs
  .map((g) => {
    const e = g.entries[0];
    return '<li><a href="/word/' + encodeURIComponent(g.slug) + '"><b>' + esc(e.display) + '</b></a> <span>/' + esc(e.ipa) + '/</span> — ' + esc(clip(plain(e.defs[0] || ''), 110)) + '</li>';
  })
  .join('');
const homeInner =
  '<div class="home-static">' +
  '<h1>Dicciunariu — Capampángan–English Dictionary</h1>' +
  "<p>A fast, free offline Kapampángan–English dictionary. 10,000+ words from Fr. Venancio Q. Samson's <em>Kapampangan Dictionary</em> (2011). No login. Type a Kapampangan word to search, or browse by letter.</p>" +
  '<h2>Browse by letter</h2><nav class="letter-links" aria-label="Browse by letter">' + letterLinks + '</nav>' +
  '<h2>Sample words</h2><ul>' + sampleWords + '</ul>' +
  '<p><a href="/translate">Translate Kapampángan ↔ English</a> · <a href="/sintang-cayanacan">Poem: Sintang Cayanacan</a></p>' +
  '</div>';
const homeHtml = injectHead(injectMain(template, homeInner), {
  title: 'Dicciunariu — Capampángan–English Dictionary',
  desc: "A fast, free offline Capampángan–English dictionary. 10,000+ words from Fr. Venancio Q. Samson's Kapampangan Dictionary (2011). No login.",
  canonical: SITE + '/',
  jsonld: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Dicciunariu',
    alternateName: 'Dicciunariu — Capampángan–English Dictionary',
    url: SITE + '/',
    description: "Capampángan–English dictionary with 10,000+ words from Fr. Venancio Q. Samson's Kapampangan Dictionary (2011).",
    potentialAction: {
      '@type': 'SearchAction',
      target: SITE + '/#/?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  },
});
fs.writeFileSync(path.join(DIST, 'index.html'), homeHtml);

// ---------- word pages ----------
let wordCount = 0;
const usedTitles = new Set();
const usedDescs = new Set();
// Some source rows share a displayed headword (e.g. different accents/edits).
// Keep the plain title on the page whose slug matches the headword, and add a
// numeric suffix to the other colliding pages so every title stays unique.
const titleOwners = new Map();
for (const g of groups.values()) {
  const display = g.entries[0].display;
  const base = display + ' — Capampángan–English Dictionary | Dicciunariu';
  if (!titleOwners.has(base)) titleOwners.set(base, { display, slugs: [] });
  titleOwners.get(base).slugs.push(g.slug);
}
const preferredTitleSlug = new Map();
for (const [base, { display, slugs }] of titleOwners) {
  if (slugs.length > 1) {
    const own = slugFor(display);
    preferredTitleSlug.set(base, slugs.includes(own) ? own : slugs[0]);
  }
}
for (const g of groups.values()) {
  const e = g.entries[0];
  const canonical = SITE + '/word/' + encodeURIComponent(g.slug);
  const rawDesc = plain(e.display + ' — ' + (e.defs[0] || 'Kapampángan–English dictionary entry from Samson (2011).'));
  const baseTitle = e.display + ' — Capampángan–English Dictionary | Dicciunariu';
  let title = baseTitle;
  const preferred = preferredTitleSlug.get(baseTitle);
  if (preferred && preferred !== g.slug) {
    let n = 2;
    do {
      title = e.display + ' (' + n + ') — Capampángan–English Dictionary | Dicciunariu';
      n++;
    } while (usedTitles.has(title));
  }
  usedTitles.add(title);
  let desc = clip(rawDesc, 158);
  if (usedDescs.has(desc)) {
    let n = 2;
    do {
      const suffix = ' (entry ' + n + ')';
      desc = clip(rawDesc, 158 - suffix.length) + suffix;
      n++;
    } while (usedDescs.has(desc));
  }
  usedDescs.add(desc);
  const entriesHtml = g.entries
    .map((en) => {
      const defs = en.defs
        .map((d) => '<p>' + esc(plain(d)) + '</p>')
        .join('');
      return (
        '<section class="entry-static">' +
        (en.posFinal ? '<p class="pos">' + esc(en.posFinal) + '</p>' : '') +
        '<div class="defs">' + defs + '</div>' +
        '</section>'
      );
    })
    .join('');
  const inner =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Dictionary</a> › <a href="/letter/' +
    esc(g.letter) +
    '">' +
    esc(g.letter) +
    '</a></nav>' +
    '<article class="word-static">' +
    '<div class="word-head"><h1 class="word-title">' +
    esc(e.display) +
    '</h1> <span class="ipa">/' +
    esc(e.ipa) +
    '/</span></div>' +
    (e.alt ? '<p class="word-alt">Other spelling: ' + esc(e.alt) + '</p>' : '') +
    entriesHtml +
    '<p class="note"><a href="/letter/' +
    esc(g.letter) +
    '">Browse all ' +
    esc(g.letter) +
    ' words</a> · <a href="/">Search the dictionary</a></p>' +
    '</article>';
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: e.display,
    alternateName: e.alt || undefined,
    description: clip(plain(g.entries.map((en) => en.defs.join(' ')).join(' ')), 300),
    inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'Dicciunariu — Capampángan–English Dictionary', url: SITE + '/' },
    url: canonical,
  };
  const html = injectHead(injectMain(template, inner), {
    title,
    desc,
    canonical,
    jsonld,
  });
  writePage(path.join('word', g.slug + '.html'), html);
  wordCount += 1;
}

// ---------- letter pages ----------
const letterList = [...letters.values()].sort((a, b) => a.letter.localeCompare(b.letter));
const alphaNav =
  '<nav class="alpha-static" aria-label="Letters">' +
  letterList.map((x) => '<a href="/letter/' + x.letter + '"' + (x.letter === '' ? '' : '') + '>' + esc(x.letter) + '</a>').join(' ') +
  '</nav>';
let letterCount = 0;
for (const L of letterList) {
  const canonical = SITE + '/letter/' + L.letter;
  const items = L.groups
    .map((g) => {
      const e = g.entries[0];
      return (
        '<li><a href="/word/' +
        encodeURIComponent(g.slug) +
        '"><b>' +
        esc(e.display) +
        '</b></a> <span class="ipa">/' +
        esc(e.ipa) +
        '/</span>' +
        (e.posFinal ? ' <span class="pos">' + esc(e.posFinal) + '</span>' : '') +
        ' — ' +
        esc(clip(plain(e.defs[0] || ''), 130)) +
        '</li>'
      );
    })
    .join('');
  const inner =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Dictionary</a> › ' +
    esc(L.letter) +
    '</nav>' +
    alphaNav +
    '<h1>Words starting with ' +
    esc(L.letter) +
    '</h1>' +
    '<p class="note">' +
    L.count +
    ' entries · ' +
    L.groups.length +
    ' word pages</p>' +
    '<ul class="word-index">' +
    items +
    '</ul>';
  const html = injectHead(injectMain(template, inner), {
    title: 'Words starting with ' + L.letter + ' — Capampángan–English Dictionary | Dicciunariu',
    desc: 'Kapampángan words starting with ' + L.letter + ' — ' + L.count + ' entries with definitions and pronunciation from Samson’s Kapampangan Dictionary (2011).',
    canonical,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Words starting with ' + L.letter,
      url: canonical,
      isPartOf: { '@type': 'WebSite', name: 'Dicciunariu', url: SITE + '/' },
    },
  });
  writePage(path.join('letter', L.letter + '.html'), html);
  letterCount += 1;
}

// ---------- sitemap.xml ----------
const urls = [];
const addUrl = (loc, priority, changefreq = 'monthly') => urls.push({ loc, priority, changefreq });
addUrl(SITE + '/', '1.0', 'weekly');
addUrl(SITE + '/translate', '0.6');
addUrl(SITE + '/sintang-cayanacan', '0.5');
for (const L of letterList) addUrl(SITE + '/letter/' + L.letter, '0.5');
const slugs = [...groups.values()].map((g) => g.slug).sort();
for (const slug of slugs) addUrl(SITE + '/word/' + encodeURIComponent(slug), '0.8');
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls
    .map(
      (u) =>
        '  <url><loc>' +
        xmlEsc(u.loc) +
        '</loc><lastmod>' +
        TODAY +
        '</lastmod><changefreq>' +
        u.changefreq +
        '</changefreq><priority>' +
        u.priority +
        '</priority></url>'
    )
    .join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
const publicDir = path.join(ROOT, 'public');
if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemap);
if (!fs.existsSync(path.join(DIST, 'robots.txt')) && fs.existsSync(path.join(publicDir, 'robots.txt'))) {
  fs.copyFileSync(path.join(publicDir, 'robots.txt'), path.join(DIST, 'robots.txt'));
}
// Ensure word/letter requests are static files, not the SPA rewrite.
const vjPath = path.join(DIST, 'vercel.json');
if (fs.existsSync(vjPath)) {
  try {
    const vj = JSON.parse(fs.readFileSync(vjPath, 'utf8'));
    if (Array.isArray(vj.rewrites)) {
      vj.rewrites = vj.rewrites.filter((r) => !/^\/word\//.test(r.source || '') && !/^\/letter\//.test(r.source || ''));
    }
    vj.cleanUrls = true;
    fs.writeFileSync(vjPath, JSON.stringify(vj, null, 2) + '\n');
  } catch (err) {
    console.warn('vercel.json patch skipped:', err.message);
  }
}

console.log(`prerendered home + ${letterCount} letter pages + ${wordCount} word pages; sitemap URLs ${urls.length}; edits ${edits.size}; dist ${DIST}`);
