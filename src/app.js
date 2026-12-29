import {
  state,
  loadIndex,
  loadLetter,
  preloadAll,
  searchHeadwords,
  searchDefinitionsWithCount,
  headwordByKey,
  findHeadwords,
  wordGroup,
  groupOf,
  slugFor,
  snippet,
  onChange,
  topWord,
  altHeadword,
  norm,
  findHeadwordsLoose,
  spelling,
  setSpelling,
} from './data.js';
import { loadBergano, bSearch, bLetters, bRows, bLetterRows } from './bergano.js';
import { stars, recent, history } from './store.js';
import { h, frag, toast, copyText } from './ui.js';
import * as sb from './supabase.js';
import { loadEdits, editFor, editKeyFor, imagesFor, imageUrl, displayWord, ipaOverrideFor, wordKey, differsFromEntry } from './edits.js';
import { canInlineEdit, inlineEditorOpen, closeInlineEditor, openInlineEditor } from './inline-edit.js';
import { audioReviewFor, setAudioReview } from './audio-review.js';
import { openSourceSnapshot } from './snapshot.js';
import { isNative, onBack } from './native.js';
import { renderTranslate, renderTranslateTest } from './translate.js';
import { segments } from './xref.js';
import { ipa } from './g2p.js';
import { playIpa, speakWord } from './speech.js';
import { POEM_TITLE, POEM_AUTHOR, POEM_STANZAS } from './poem.js';

const view = document.getElementById('view');
const input = document.getElementById('q');
const clearBtn = document.getElementById('clear');
const alphaBar = document.getElementById('alpha');
const toastEl = document.getElementById('toast');

const ui = {
  query: '',
  expanded: false,
  browse: { letter: null, shown: 0 },
  token: 0,
  inlineSaving: false,
};

// Saved words and history use the printed entry number (ord), so each of the
// several entries for one word saves on its own.
function entryKey(hw) {
  return String(hw.ord);
}

function entryOf(hw) {
  const arr = state.byLetter.get(hw.l);
  return arr ? arr[hw.i] : null;
}

function firstDef(hw) {
  const ed = editFor(editKeyFor(hw));
  if (ed && Array.isArray(ed.definitions) && ed.definitions.length) return ed.definitions[0];
  const e = entryOf(hw);
  if (!e || !e.d || !e.d.length) return '';
  return e.d[0].replace(/\s+/g, ' ').trim();
}

/* routing -------------------------------------------------------------- */

const BASE = import.meta.env.BASE_URL || '/';
const ROOT = BASE.startsWith('/') ? BASE : '/';

// A word page lives at /word/<slug>. Each entry also keeps its own page.
function wordPath() {
  const m = location.pathname.match(/\/word\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : '';
}

function letterPath() {
  const m = location.pathname.match(/\/letter\/([A-Za-z])\/?$/);
  return m ? m[1].toUpperCase() : '';
}

function translatePath() {
  return /\/translate\/?$/.test(location.pathname);
}

function translateTestPath() {
  return /\/translate\/test\/?$/.test(location.pathname);
}

function poemPath() {
  return /\/sintang-cayanacan\/?$/.test(location.pathname);
}

function wordHref(slug) {
  return ROOT + 'word/' + encodeURIComponent(slug);
}

// The Spanish ⇄ Kapampangan side is hidden from normal use. Its code and data
// stay in the app, but only a URL with ?mode=spanish reaches it. The home page
// never links to it.
const SPANISH = (() => {
  try {
    return new URLSearchParams(location.search).get('mode') === 'spanish';
  } catch {
    return false;
  }
})();

function parseRoute() {
  const hash = location.hash;
  if (!hash || hash === '#') {
    const slug = wordPath();
    if (slug) return { name: 'word-group', slug };
    const letter = letterPath();
    if (letter) return { name: 'letter', letter };
    if (translateTestPath()) return { name: 'translate-test' };
    if (translatePath()) return { name: 'translate' };
    if (poemPath()) return { name: 'poem' };
    if (SPANISH) return { name: 'es-home' };
  }
  const raw = decodeURIComponent(hash.replace(/^#/, ''));
  const parts = pathPart(raw).split('/').filter(Boolean);
  if (!parts.length) return SPANISH ? { name: 'es-home' } : { name: 'home' };
  if (parts[0] === 'word' && parts[1]) return { name: 'word-group', slug: parts[1] };
  if (parts[0] === 'es') {
    if (!SPANISH) return { name: 'home' };
    if (parts[1] === 'w' && parts[2] !== undefined) return { name: 'es-word', index: Number(parts[2]) };
    if (parts[1] === 'l' && parts[2]) return { name: 'es-letter', letter: parts[2].toUpperCase() };
    return { name: 'es-home' };
  }
  if (parts[0] === 'w' && parts[1] && parts[2] !== undefined)
    return { name: 'word', letter: parts[1].toUpperCase(), index: Number(parts[2]) };
  if (parts[0] === 'l' && parts[1]) return { name: 'letter', letter: parts[1].toUpperCase() };
  if (parts[0] === 'translate' && parts[1] === 'test') return { name: 'translate-test' };
  if (parts[0] === 'translate') return { name: 'translate' };
  if (parts[0] === 'starred') return { name: 'starred' };
  if (parts[0] === 'about') return { name: 'about' };
  if (parts[0] === 'pronunciation') return { name: 'pronunciation' };
  if (parts[0] === 'blog') return { name: 'blog' };
  if (parts[0] === 'post' && parts[1]) return { name: 'post', slug: parts[1] };
  // The Android app has no admin console. Sign-in stays on the web site.
  if (parts[0] === 'admin') return isNative ? { name: 'home' } : { name: 'admin' };
  return { name: 'home' };
}

function hashQuery() {
  const raw = location.hash;
  const i = raw.indexOf('?');
  if (i === -1) return '';
  try {
    return new URLSearchParams(raw.slice(i + 1)).get('q') || '';
  } catch {
    return '';
  }
}

function searchHash(q) {
  const t = (q || '').trim();
  return '#/' + (t ? '?q=' + encodeURIComponent(t) : '');
}

function isEs(route) {
  return Boolean(route && String(route.name).startsWith('es'));
}

function esHash(q) {
  const t = (q || '').trim();
  return '#/es' + (t ? '?q=' + encodeURIComponent(t) : '');
}

function currentSearchHash(q) {
  return isEs(currentRoute || parseRoute()) ? esHash(q) : searchHash(q);
}

function pathPart(hash) {
  const i = hash.indexOf('?');
  return i === -1 ? hash : hash.slice(0, i);
}

let currentRoute = null;
let routeKey = '';
let typingInSearch = false;

async function render() {
  // Leaving a /word/<slug> page for a hash route: drop the path so the hash
  // route shows the right page.
  if (location.hash && location.hash !== '#' && (wordPath() || letterPath() || translatePath() || poemPath())) {
    window.history.replaceState(null, '', ROOT + location.search + location.hash);
  }
  const route = parseRoute();
  // The home page has no real path. If the visitor comes back to it from
  // /translate, put the address back to the site root.
  if (route.name === 'home' && translatePath()) {
    window.history.replaceState(null, '', ROOT + location.search + location.hash);
  }
  const key = location.pathname + location.hash;
  const isNewRoute = key !== routeKey;
  const isNewPath = pathPart(key) !== pathPart(routeKey);
  currentRoute = route;
  routeKey = key;
  document.body.classList.toggle('tr-mode', route.name === 'translate' || route.name === 'translate-test');
  document.body.classList.toggle('poem-mode', route.name === 'poem');
  // The query lives in the URL (#/?q=…), so Back restores the last search.
  // While the visitor is typing, the box is the source of truth: do not
  // overwrite it mid-keystroke.
  if (isNewRoute && (route.name === 'home' || route.name === 'es-home')) {
    if (!typingInSearch) {
      const q = hashQuery();
      ui.query = q;
      input.value = q;
      clearBtn.hidden = !q;
    }
  }
  typingInSearch = false;
  if (isNewPath) {
    if (route.name !== 'home' && route.name !== 'letter' && route.name !== 'es-home' && route.name !== 'es-letter') input.blur();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  updateMode();
  updateAlpha();
  updateNav();
  setNoindex(route.name === 'admin');
  const token = ++ui.token;
  closePoemPanel();
  closeInlineEditor({ restore: false });
  if (ui.currentObserver) {
    ui.currentObserver.disconnect();
    ui.currentObserver = null;
  }
  view.replaceChildren();
  try {
    if (route.name === 'home') renderHome(token);
    else if (route.name === 'translate') renderTranslate(view);
    else if (route.name === 'translate-test') renderTranslateTest(view);
    else if (route.name === 'poem') renderPoem();
    else if (route.name === 'word-group') renderWordGroup(route);
    else if (route.name === 'word') await renderWord(route, token);
    else if (route.name === 'letter') await renderBrowse(route, token);
    else if (route.name === 'starred') await renderStarred(token);
    else if (route.name === 'about') renderAbout();
    else if (route.name === 'pronunciation') {
      const m = await import('./pronunciation.js');
      if (token !== ui.token) return;
      m.renderPronunciation(view);
    }
    else if (route.name === 'es-home' || route.name === 'es-word' || route.name === 'es-letter') await renderEs(route, token);
    else if (route.name === 'blog') {
      const m = await import('./blog.js');
      if (token !== ui.token) return;
      await m.renderBlog(view, { alive: () => token === ui.token });
    } else if (route.name === 'post') {
      const m = await import('./blog.js');
      if (token !== ui.token) return;
      await m.renderPost(view, route.slug, { alive: () => token === ui.token });
    } else if (route.name === 'admin') {
      const m = await import('./admin.js');
      if (token !== ui.token) return;
      view.replaceChildren();
      await m.renderAdmin(view, {
        alive: () => token === ui.token,
        refresh: () => render(),
      });
    }
  } catch (err) {
    console.error(err);
    if (token === ui.token) view.append(h('p', { class: 'empty', text: 'Could not load the dictionary. Check your connection and try again.' }));
  }
}

let hasBlog = false;

// The Blog link is shown only when a published post exists.
async function refreshBlogLink() {
  const link = document.getElementById('nav-blog');
  if (!link || !sb.configured()) return;
  hasBlog = await sb.hasPublishedPosts();
  link.hidden = !hasBlog;
}

function updateNav() {
  const n = stars.count();
  const link = document.getElementById('nav-starred');
  link.hidden = isEs(currentRoute);
  link.replaceChildren(document.createTextNode('Saved'));
  if (n) link.append(h('span', { class: 'count', text: ' ' + n }));
  // The blog link appears only when Supabase is set up; the admin link only
  // when the admin is signed in, so public pages never show it.
  const blog = document.getElementById('nav-blog');
  if (blog) blog.hidden = !(sb.configured() && hasBlog);
  const admin = document.getElementById('nav-admin');
  if (admin) admin.hidden = isNative || !(sb.configured() && sb.signedIn());
}

let robotsMeta = null;
function setNoindex(on) {
  if (on) {
    if (!robotsMeta) {
      robotsMeta = h('meta', { name: 'robots', content: 'noindex, nofollow' });
      document.head.append(robotsMeta);
    }
  } else if (robotsMeta) {
    robotsMeta.remove();
    robotsMeta = null;
  }
}

function updateMode() {
  const es = isEs(currentRoute);
  input.placeholder = es ? 'Search Spanish or Kapampangan' : 'Search Kapampangan or English';
  input.setAttribute('aria-label', es ? 'Search Spanish or Kapampangan' : 'Search the dictionary');
  const kp = document.getElementById('dir-kp');
  const spa = document.getElementById('dir-es');
  if (kp) kp.setAttribute('aria-current', es ? 'false' : 'true');
  if (spa) spa.setAttribute('aria-current', es ? 'true' : 'false');
  document.body.classList.toggle('es-mode', es);
  const sub = document.querySelector('.brand-sub');
  if (sub) sub.textContent = es ? 'Spanish · Kapampangan' : 'Capampángan · English';
}

function updateAlpha() {
  const es = isEs(currentRoute);
  if (!es && !state.index) return;
  const letters = es ? bLetters() : state.index.letters;
  const activeName = es ? 'es-letter' : 'letter';
  const f = frag();
  for (const { letter, count } of letters) {
    const href = es ? '#/es/l/' + encodeURIComponent(letter) : '#/l/' + letter;
    const active = Boolean(currentRoute && currentRoute.name === activeName && currentRoute.letter === letter);
    f.append(
      h(
        'a',
        { href, 'data-letter': letter, 'aria-current': active ? 'true' : 'false', 'aria-label': letter + ', ' + count + ' entries' },
        h('b', { text: letter }),
        h('small', { text: String(count) })
      )
    );
  }
  alphaBar.replaceChildren(f);
  alphaBar.dataset.mode = es ? 'es' : 'kp';
}

/* home and search ------------------------------------------------------- */

function renderHome(token) {
  const q = ui.query.trim();
  if (q) return renderSearch(token);

  const wrap = frag();
  const recentKeys = recent.all().filter((k) => headwordByKey(k));
  const hist = history.all();

  if (hist.length) {
    wrap.append(h('div', { class: 'section-title' }, 'Recent searches', h('span', { text: hist.length + '' })));
    const chips = h('div', { class: 'chips' });
    for (const term of hist) chips.append(h('button', { class: 'chip', type: 'button', onclick: () => runSearch(term) }, term));
    wrap.append(chips);
  }

  if (recentKeys.length) {
    wrap.append(h('div', { class: 'section-title' }, 'Recently viewed', h('span', { text: recentKeys.length + '' })));
    const list = h('div', { class: 'list' });
    for (const key of recentKeys.slice(0, 6)) {
      const hw = headwordByKey(key);
      if (hw) list.append(headwordRow(hw));
    }
    wrap.append(list);
  }

  if (!hist.length && !recentKeys.length) {
    wrap.append(
      h('p', { class: 'lede', text: 'Type a Kapampangan word to see suggestions. Press Enter to search an English word.' }),
      h('div', { class: 'section-title' }, 'Start here'),
      h(
        'div',
        { class: 'chips' },
        ...['asa', 'ab-bual', 'macuyad', 'Dios', 'tau', 'salamat'].map((w) =>
          h('button', { class: 'chip', type: 'button', onclick: () => runSearch(w) }, w)
        )
      ),
      h('div', { class: 'section-title' }, 'Browse'),
      h('p', { class: 'note' }, 'Tap a letter above, or open ',
        h('a', { href: '#/about', style: 'color:var(--maroon)' }, 'About'),
        ' for how to use the dictionary.')
    );
  }
  view.append(wrap);
  if (ui.query.trim() && token !== ui.token) return;
}

// "Other spelling:" line. A link only when the row itself is not a link.
function altLine(hw, asLink = false) {
  const alt = altHeadword(hw);
  if (!alt) return null;
  const label = 'Other spelling: ';
  if (!asLink) return h('div', { class: 'row-alt' }, label, h('span', { class: 'alt-word', text: alt }));
  return h('p', { class: 'word-alt' }, label, h('a', { href: '#/?q=' + encodeURIComponent(alt), text: alt }));
}

function headwordRow(hw) {
  const ed = editFor(editKeyFor(hw));
  const entry = entryOf(hw);
  const pron = (ed && ed.pronunciation) || (entry ? entry.p : '');
  const pos = (ed && ed.pos) || hw.pos;
  const def = firstDef(hw);
  return h(
    'a',
    { class: 'row', href: wordHref(hw.slug || slugFor(hw.w)) },
    h(
      'div',
      { class: 'row-head' },
      h('span', { class: 'row-word', text: displayWord(hw) }),
      h('span', { class: 'row-ipa', text: '/' + (ipaOverrideFor(hw) || ipa(displayWord(hw), { loan: hw.loan })) + '/' }),
      pron ? h('span', { class: 'row-pron', text: pron }) : null,
      pos ? h('span', { class: 'pos', text: pos }) : null
    ),
    altLine(hw),
    def ? h('div', { class: 'row-def', text: def }) : null
  );
}

function defRow(match, token) {
  const hw = match.hw;
  const e = entryOf(hw);
  const ed = editFor(editKeyFor(hw, e));
  const edDefs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : null;
  const original = edDefs ? edDefs[match.defIndex] || '' : e && e.d ? e.d[match.defIndex] || '' : '';
  const pron = (ed && ed.pronunciation) || (e && e.p);
  const pos = (ed && ed.pos) || hw.pos;
  const s = original ? snippet(original, match.pos, (ui.query.trim() || '').length) : null;
  const prev = h(
    'div',
    { class: 'row-def' },
    s ? s.before : '',
    s ? h('mark', { text: s.hit }) : '',
    s ? s.after : ''
  );
  return h(
    'a',
    { class: 'row', href: wordHref(hw.slug || slugFor(hw.w)) },
    h(
      'div',
      { class: 'row-head' },
      h('span', { class: 'row-word', text: displayWord(hw) }),
      h('span', { class: 'row-ipa', text: '/' + (ipaOverrideFor(hw) || ipa(displayWord(hw), { loan: hw.loan })) + '/' }),
      pron ? h('span', { class: 'row-pron', text: pron }) : null,
      pos ? h('span', { class: 'pos', text: pos }) : null
    ),
    altLine(hw),
    prev
  );
}

function runSearch(term) {
  ui.query = term;
  ui.expanded = false;
  input.value = term;
  clearBtn.hidden = !term;
  const target = currentSearchHash(term);
  if (parseRoute().name !== 'home') {
    history.add(term);
    location.hash = target;
  } else {
    window.history.replaceState(null, '', target);
    render();
  }
  input.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderSearch(token) {
  const q = ui.query.trim();
  const wrap = frag();
  const hwLimit = ui.expanded ? 150 : 40;
  const matches = searchHeadwords(q, hwLimit);
  const defsReady = state.defIndex.length > 0;
  const defResult = defsReady ? searchDefinitionsWithCount(q, ui.expanded ? 80 : 16) : { matches: [], total: 0 };
  const defMatches = defResult.matches;
  const totalDefs = defResult.total;
  const showDefs = defMatches.length > 0 && (ui.expanded || matches.length < 8 || totalDefs > matches.length);

  if (!matches.length && !defMatches.length) {
    wrap.append(h('p', { class: 'empty' }, 'No entries for “', q, '”.'));
    if (!state.allLoaded && q) {
      wrap.append(h('p', { class: 'note', text: 'The dictionary is still loading on this device. English search improves as it finishes.' }));
    }
    if (!state.allLoaded && !defMatches.length) {
      setTimeout(() => { if (token === ui.token) renderSearch(token); }, 1200);
    }
    view.append(wrap);
    return;
  }

  if (matches.length) {
    wrap.append(
      h('div', { class: 'section-title' }, 'Kapampangan', h('span', { text: matches.length + (matches.length >= hwLimit ? '+' : '') + ' shown' }))
    );
    const list = h('div', { class: 'list' });
    for (const row of matches) list.append(headwordRow(row.hw));
    wrap.append(list);
  } else {
    wrap.append(h('p', { class: 'note', text: 'No Kapampangan headword matches. These entries have your word in their English definition:' }));
  }

  if (showDefs) {
    wrap.append(
      h('div', { class: 'section-title' }, 'In English definitions', h('span', { text: totalDefs + ' found' }))
    );
    const list2 = h('div', { class: 'list' });
    for (const m of defMatches) list2.append(defRow(m, token));
    wrap.append(list2);
    if (!ui.expanded && totalDefs > defMatches.length) {
      wrap.append(
        h('button', { class: 'show-more', type: 'button', onclick: () => { ui.expanded = true; history.add(q); render(); } }, 'Show all English matches')
      );
    }
  } else if (!state.allLoaded && q.length >= 2) {
    wrap.append(h('p', { class: 'note', text: 'English definition search is loading (' + state.defsLoaded + '/26 letters).' }));
    setTimeout(() => { if (token === ui.token && ui.query === q) renderSearch(token); }, 1500);
  }

  view.append(wrap);
}

/* Spanish ⇄ Kapampangan -------------------------------------------------- */

function esRow(m) {
  return h(
    'a',
    { class: 'row', href: '#/es/w/' + m.i },
    h(
      'div',
      { class: 'row-head' },
      h('span', { class: 'row-word', text: m.es }),
      h('span', { class: 'side-badge' + (m.side === 'kp' ? ' alt' : ''), text: m.side === 'kp' ? 'Kapampangan match' : 'Spanish match' })
    ),
    m.kp ? h('div', { class: 'row-kp', text: m.kp }) : null,
    h('div', { class: 'row-page', text: 'Bergano Vocabulario — page ' + m.page })
  );
}

async function renderEs(route, token) {
  try {
    await loadBergano();
  } catch {
    if (token === ui.token) view.append(h('p', { class: 'empty', text: 'Could not load the Spanish–Kapampangan data.' }));
    return;
  }
  if (token !== ui.token) return;
  updateAlpha();
  if (route.name === 'es-word') return renderEsWord(route);
  if (route.name === 'es-letter') return renderEsLetter(route);
  renderEsHome();
}

function renderEsHome() {
  const q = ui.query.trim();
  if (q) return renderEsSearch(q);
  view.append(
    h('p', { class: 'lede', text: 'Type a Spanish or Kapampangan word. Both sides are searched at once.' }),
    h('div', { class: 'section-title' }, 'Start here'),
    h(
      'div',
      { class: 'chips' },
      ...['abadejo', 'zacate', 'zafar'].map((w) => h('button', { class: 'chip', type: 'button', onclick: () => runSearch(w) }, w))
    ),
    h('p', { class: 'note', text: 'Entries come from the Bergano Vocabulario. The page number is the one in the printed book.' })
  );
}

function renderEsSearch(q) {
  const limit = ui.expanded ? 150 : 60;
  const matches = bSearch(q, limit);
  if (!matches.length) {
    view.append(h('p', { class: 'empty' }, 'No entries for “', q, '”.'));
    return;
  }
  view.append(
    h('div', { class: 'section-title' }, 'Spanish ⇄ Kapampangan', h('span', { text: matches.length + (matches.length >= limit ? '+' : '') + ' shown' }))
  );
  const list = h('div', { class: 'list' });
  for (const m of matches) list.append(esRow(m));
  view.append(list);
}

function renderEsWord(route) {
  const row = bRows()[route.index];
  const back = h('a', { class: 'back', href: '#/es', text: '← Spanish · Kapampangan' });
  if (!Array.isArray(row)) {
    view.append(back, h('p', { class: 'empty', text: 'Entry not found.' }));
    return;
  }
  const [page, es, kp] = row;
  view.append(
    back,
    h('div', { class: 'word-head' }, h('h1', { class: 'word-title', text: es })),
    kp ? h('p', { class: 'es-answer', text: kp }) : null,
    h('p', { class: 'note', text: 'Bergano Vocabulario — page ' + page })
  );
}

function renderEsLetter(route) {
  const rows = bLetterRows(route.letter);
  if (!rows.length) {
    view.append(h('p', { class: 'empty', text: 'No entries for this letter.' }));
    return;
  }
  view.append(
    h('div', { class: 'section-title' }, route.letter, h('span', { text: rows.length + ' entries' })),
    h('div', { class: 'list', id: 'es-list' }),
    h('p', { class: 'note', id: 'es-status' })
  );
  const list = document.getElementById('es-list');
  const status = document.getElementById('es-status');
  const CHUNK = 80;
  let shown = Math.min(rows.length, CHUNK);
  function draw(from, to) {
    const f = frag();
    for (let i = from; i < to; i++) {
      const r = rows[i];
      f.append(esRow({ i: r.i, page: r.page, es: r.es, kp: r.kp, side: 'es' }));
    }
    list.append(f);
    status.textContent = 'Showing ' + to + ' of ' + rows.length;
  }
  draw(0, shown);
  if (shown < rows.length) {
    const btn = h('button', { class: 'show-more', type: 'button' }, 'Show more');
    btn.addEventListener('click', () => {
      const from = shown;
      shown = Math.min(rows.length, shown + CHUNK);
      draw(from, shown);
      if (shown >= rows.length) btn.remove();
    });
    view.append(btn);
  }
}

/* letter browse --------------------------------------------------------- */

function browseRow(letter, i) {
  const arr = state.byLetter.get(letter);
  const e = arr && arr[i];
  if (!e) return null;
  const hw = headwordByKey(e.ord);
  const ed = editFor(hw ? editKeyFor(hw, e) : wordKey(letter, e.w));
  const pron = (ed && ed.pronunciation) || e.p;
  const pos = (ed && ed.pos) || e.pos;
  const defs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : e.d || [];
  return h(
    'a',
    { class: 'row', href: wordHref((hw && hw.slug) || slugFor(e.w)) },
    h(
      'div',
      { class: 'row-head' },
      h('span', { class: 'row-word', text: (ed && ed.headword) || topWord(hw) || e.w }),
      pron ? h('span', { class: 'row-pron', text: pron }) : null,
      pos ? h('span', { class: 'pos', text: pos }) : null
    ),
    hw ? altLine(hw) : null,
    defs[0] ? h('div', { class: 'row-def', text: defs[0].replace(/\s+/g, ' ').trim() }) : null
  );
}

async function renderBrowse(route, token) {
  const letter = route.letter;
  const meta = state.index ? state.index.letters.find((l) => l.letter === letter) : null;
  if (!meta) {
    view.append(h('p', { class: 'empty', text: 'Unknown letter.' }));
    return;
  }
  view.append(
    h('div', { class: 'section-title' }, letter, h('span', { text: meta.count + ' words' })),
    h('div', { class: 'list', id: 'browse-list' }),
    h('p', { class: 'note', id: 'browse-status' }, 'Loading…')
  );
  const list = document.getElementById('browse-list');
  const status = document.getElementById('browse-status');
  const tokenAtStart = token;

  if (!state.byLetter.has(letter)) {
    try {
      await loadLetter(letter);
    } catch {
      status.textContent = 'Could not load this letter. Try again.';
      return;
    }
  }
  if (tokenAtStart !== ui.token) return;

  const arr = state.byLetter.get(letter);
  let shown = Math.min(arr.length, Math.max(ui.browse.letter === letter ? ui.browse.shown : 0, 60));
  ui.browse = { letter, shown };

  const CHUNK = 60;
  list.replaceChildren();
  const f = frag();
  for (let i = 0; i < shown; i++) {
    const row = browseRow(letter, i);
    if (row) f.append(row);
  }
  list.append(f);
  status.textContent = `Showing ${shown} of ${arr.length}`;

  function more() {
    if (shown >= arr.length) return;
    const start = shown;
    shown = Math.min(arr.length, shown + CHUNK);
    ui.browse = { letter, shown };
    const f2 = frag();
    for (let i = start; i < shown; i++) {
      const row = browseRow(letter, i);
      if (row) f2.append(row);
    }
    list.append(f2);
    status.textContent = `Showing ${shown} of ${arr.length}`;
    if (shown >= arr.length) {
      const b = document.getElementById('more-btn');
      if (b) b.remove();
      observer.disconnect();
      if (ui.currentObserver === observer) ui.currentObserver = null;
    }
  }

  if (shown < arr.length) {
    const btn = h('button', { class: 'show-more', type: 'button', id: 'more-btn', onclick: more }, 'Show more');
    view.append(btn);
  }
  const sentinel = h('div', { style: 'height:1px' });
  view.append(sentinel);
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) more();
    },
    { rootMargin: '600px' }
  );
  observer.observe(sentinel);
  ui.currentObserver = observer;
}

/* word page (/word/<slug>) --------------------------------------------- */

// One short line that explains each part of speech.
const POS_INFO = {
  noun: 'a name of a person, place, thing or action',
  adjective: 'a word that describes a person, place or thing',
  verb: 'a word for what someone does or what happens',
  adverb: 'a word that says how, when or where',
  pronoun: 'a word used in place of a noun',
  interjection: 'a word that shows feeling',
  conjunction: 'a word that joins words or parts of a sentence',
  preposition: 'a word that shows place, time or direction',
  prefix: 'a word part added to the start of a word',
  suffix: 'a word part added to the end of a word',
};

const POS_ALIAS = { prep: 'preposition', adj: 'adjective', n: 'noun', v: 'verb', vi: 'verb', verbt: 'verb', verbi: 'verb' };

function canonicalPos(chunk) {
  const t = String(chunk || '').replace(/[.\s]+$/, '').trim().toLowerCase();
  if (!t) return '';
  if (POS_ALIAS[t]) return POS_ALIAS[t];
  for (const k of Object.keys(POS_INFO)) if (t.includes(k)) return k;
  return t;
}

// "Noun/Adjective" -> [noun, adjective]
function posList(text) {
  const out = [];
  for (const chunk of String(text || '').split(/[\/,;]|\band\b/)) {
    const p = canonicalPos(chunk);
    if (p && !out.includes(p)) out.push(p);
  }
  return out;
}

function posLabel(text) {
  const t = String(text || '').replace(/[.\s]+$/, '').trim();
  return t ? t.toUpperCase() : '';
}

function entryForHw(hw) {
  const arr = state.byLetter.get(hw.l);
  return arr ? arr[hw.i] : null;
}

function cleanText(text) {
  return String(text == null ? '' : text)
    .replace(/\s+/g, ' ')
    .trim();
}

// The entries of one word, in printed order, with exact copies dropped.
// Two entries are copies only when the word, pronunciation, part of speech,
// page, definitions and see-also text are all the same.
function groupEntries(grp) {
  const seen = new Set();
  const out = [];
  for (const hw of grp.hws) {
    const e = entryForHw(hw);
    const ekey = editKeyFor(hw, e);
    const ed = editFor(ekey);
    const posText = (ed && ed.pos) || hw.pos || (e && e.pos) || '';
    const pron = (ed && ed.pronunciation) || (e && e.p) || '';
    const defs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : (e && e.d) || [];
    const word = (ed && ed.headword) || topWord(hw);
    const key = [
      cleanText(word),
      cleanText(pron),
      cleanText(posText),
      e && e.pg ? String(e.pg) : '',
      defs.map(cleanText).join(' | '),
      cleanText(e && e.s),
    ].join('\u0000');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ hw, e, ed, ekey, posText, pron, defs, word });
  }
  return out;
}

function stripForSpeech(text) {
  return String(text || '')
    .replace(/\([^)]*\)|\([^)]*$|\[[^\]]*\]|\[[^\]]*$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'ny')
    .replace(/Ñ/g, 'Ny');
}

function listenButton(text, ipaText, useIpaOverride = false, originalKey = '', forceEdited = false) {
  const btn = h('button', { class: 'btn', type: 'button', title: 'Hear pronunciation' }, '🔊', 'Listen');
  btn.addEventListener('click', () => {
    const spoken = stripForSpeech(text);
    if (!spoken) return;
    speakWord(spoken, ipaText || ipa(text), text, useIpaOverride, originalKey, forceEdited);
  });
  return btn;
}

function audioRejectButton(hw, word, ipaText) {
  if (!hw || !canInlineEdit()) return null;
  const key = editKeyFor(hw);
  if (!key) return null;
  const reject = h(
    'button',
    { class: 'btn review-reject', type: 'button', title: 'Reject the production audio and queue it for review' },
    '✗ Reject'
  );
  const paint = () => {
    const rev = audioReviewFor(key);
    const rejected = Boolean(rev && rev.status === 'rejected');
    const approved = Boolean(rev && rev.status === 'approved');
    reject.classList.toggle('active', rejected);
    reject.title = rejected
      ? 'Audio rejected — queued for review'
      : approved
        ? 'Audio approved — press to reject and queue for review'
        : 'Reject the production audio and queue it for review';
    reject.setAttribute('aria-pressed', String(rejected));
  };
  reject.addEventListener('click', () => {
    setAudioReview({ key, word: displayWord(hw) || word, ipa: ipaText, status: 'rejected' });
    paint();
    toast('Audio rejected — queued for review');
  });
  paint();
  return reject;
}

function ipaRow(shownWord, speakText, hw) {
  if (!shownWord) return null;
  // When the owner saved a corrected headword (inline/admin edit), the app
  // detects it here: the automatic IPA and the Listen sound follow the edited
  // spelling unless an explicit IPA override is saved. The original K key
  // stays as a fallback for owner-approved hosted clips.
  const ed = hw ? editFor(editKeyFor(hw)) : null;
  const editedHeadword = (ed && ed.headword && String(ed.headword).trim()) || '';
  const wordForIpa = editedHeadword || shownWord;
  const ipaOverride = (hw && ipaOverrideFor(hw)) || '';
  const ipaText = ipaOverride || ipa(wordForIpa, { loan: hw ? hw.loan : undefined });
  const speak = editedHeadword || speakText || shownWord;
  const originalKey = (hw && hw.k) || '';
  const baseLetters = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  // Diacritic-only edit (birá -> birà): pronunciation changed, so do not reuse
  // the old hosted clip or the old stripped-key TTS override; let the edited
  // spelling drive Listen. Letter edits (kapunt -> kapurit) keep the original
  // K clip fallback.
  const diacriticEdit = Boolean(
    editedHeadword &&
      originalKey &&
      editedHeadword.normalize('NFC').toLowerCase() !== originalKey.normalize('NFC').toLowerCase() &&
      baseLetters(editedHeadword) === baseLetters(originalKey)
  );
  return h(
    'div',
    { class: 'word-ipa-row' },
    h('span', { class: 'word-ipa-label', text: 'IPA' }),
    h('span', { class: 'word-ipa', text: '/' + ipaText + '/' }),
    listenButton(
      speak,
      ipaText,
      Boolean(ipaOverride),
      diacriticEdit ? '' : originalKey,
      diacriticEdit
    ),
    audioRejectButton(hw, displayWord(hw) || shownWord, ipaText)
  );
}

function spellingToggle() {
  const btn = h(
    'button',
    { class: 'btn', type: 'button' },
    spelling() === 'original' ? 'Show K spelling' : 'Show original spelling'
  );
  btn.addEventListener('click', () => {
    setSpelling(spelling() === 'original' ? 'k' : 'original');
    window.dispatchEvent(new Event('popstate'));
  });
  return btn;
}

// The word pages of one letter, once per exact headword, in first-appearance
// order. Used by the continuous word feed after an opened entry.
function orderedLetterGroups(letter) {
  const arr = state.byLetter.get(letter) || [];
  const seen = new Set();
  const out = [];
  for (const e of arr) {
    const hw = headwordByKey(e.ord);
    const grp = hw && groupOf(hw);
    if (!grp || seen.has(grp.slug)) continue;
    seen.add(grp.slug);
    out.push(grp);
  }
  return out;
}

function wordGroupContent(grp, { heading = 'h2', actions = false, onEdit = null } = {}) {
  const entries = groupEntries(grp);
  const f = frag();
  if (!entries.length) return f;

  const first = entries[0];
  const word = first.word;
  const n = entries.length;

  const posNames = [];
  for (const en of entries) for (const p of posList(en.posText)) if (!posNames.includes(p)) posNames.push(p);

  const head = h(
    'div',
    { class: 'word-head group-head' },
    h(heading, { class: 'word-title', text: word }),
    ipaRow(first.hw.k || word, first.hw.k || word, first.hw),
    altLine(first.hw, true),
    h('p', { class: 'group-count', text: n + (n === 1 ? ' entry' : ' entries') }),
    posNames.length ? h('p', { class: 'group-pos', text: posNames.join(', ') }) : null
  );
  f.append(head);
  if (actions) f.append(h('div', { class: 'actions' }, spellingToggle()));

  if (posNames.length) {
    const list = h('dl', { class: 'pos-legend' });
    for (const p of posNames) {
      list.append(
        h('dt', {}, h('span', { class: 'pos', text: p.toUpperCase() })),
        h('dd', { text: POS_INFO[p] || 'the kind of word, as printed in this entry' })
      );
    }
    f.append(list);
  }

  const imgs = imagesFor(editKeyFor(first.hw));
  if (imgs.length) {
    const g = gallery(imgs);
    if (g) f.append(g);
  }

  entries.forEach((en, i) => {
    const label = posLabel(en.posText);
    const block = h('article', {
      class: 'entry-block',
      'data-ord': en.e ? String(en.e.ord) : '',
    });
    const display = h('div', { class: 'entry-display' });
    const entryTop = h(
      'div',
      { class: 'entry-top' },
      h('span', { class: 'entry-num', text: 'Entry ' + (i + 1) + ' of ' + n }),
      // Signed-in admin: show an entry's own headword when it differs from
      // the group title, so correcting a later entry is visible after saving.
      onEdit && n > 1 && en.word && en.word !== word
        ? h('span', { class: 'entry-word', text: en.word })
        : null,
      label ? h('span', { class: 'pos', text: label }) : null,
      en.pron && en.pron !== word ? h('span', { class: 'word-pron', text: en.pron }) : null,
      en.e && en.e.pg ? h('span', { class: 'entry-page', text: 'page ' + en.e.pg }) : null
    );
    if (onEdit && en.e && en.hw) {
      if (en.e.pg) {
        const sourceBtn = h(
          'button',
          {
            class: 'btn small inline-edit-btn',
            type: 'button',
            title: 'View the original 2011 page snippet',
            'aria-label': 'View source snapshot for ' + (en.word || word),
          },
          '📖',
          'Source'
        );
        sourceBtn.addEventListener('click', () =>
          openSourceSnapshot({ ord: en.e.ord, word: en.word || word, page: en.e.pg })
        );
        entryTop.append(sourceBtn);
      }
      const editBtn = h(
        'button',
        {
          class: 'btn small inline-edit-btn',
          type: 'button',
          title: 'Edit this entry in place',
          'aria-label': 'Edit ' + (en.word || word),
        },
        '✎',
        'Edit'
      );
      editBtn.addEventListener('click', () => onEdit(en, block, display));
      entryTop.append(editBtn);
    }
    display.append(entryTop);
    const defsEl = defsNode(en.defs);
    if (defsEl) display.append(defsEl);
    if (en.e && en.e.s) display.append(seeAlsoNode(en.e.s));
    block.append(display);
    f.append(block);
  });
  return f;
}

function appendFeedEnd(letter) {
  const letters = state.index ? state.index.letters : [];
  const at = letters.findIndex((x) => x.letter === letter);
  const next = at >= 0 ? letters[at + 1] : null;
  const end = h(
    'p',
    { class: 'note feed-end' },
    'End of letter ' + letter + ' · ',
    h('a', { href: '#/l/' + letter, text: 'Browse ' + letter })
  );
  if (next) end.append(' · ', h('a', { href: '#/l/' + next.letter, text: 'Next letter ' + next.letter + ' →' }));
  view.append(end);
}

const FEED_CHUNK = 6;

// After an opened word page, scrolling down brings the next word of the same
// letter as a full entry, so the reader can keep going without going back to
// the browse list. More entries arrive as the sentinel nears the viewport.
function mountWordFeed(letter, items, start, buildItem) {
  if (!items || start >= items.length) {
    appendFeedEnd(letter);
    return;
  }
  const feed = h('div', { class: 'word-feed' });
  const sentinel = h('div', { class: 'feed-sentinel', 'aria-hidden': 'true' });
  view.append(feed, sentinel);
  let pos = start;
  let done = false;
  let observer = null;

  function finish() {
    if (done) return;
    done = true;
    if (observer) observer.disconnect();
    if (ui.currentObserver === observer) ui.currentObserver = null;
    sentinel.remove();
    appendFeedEnd(letter);
  }

  function more() {
    if (done) return;
    const stop = Math.min(items.length, pos + FEED_CHUNK);
    const batch = frag();
    for (let i = pos; i < stop; i++) {
      const item = buildItem(items[i], i);
      if (item) batch.append(item);
    }
    feed.append(batch);
    pos = stop;
    if (pos >= items.length) finish();
  }

  more();
  if (!done) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting)) more();
      },
      { rootMargin: '900px' }
    );
    observer.observe(sentinel);
    ui.currentObserver = observer;
  }
}

// Open the admin editor for one entry, replacing that entry's display inside
// the same block. Saving repaints only that word unit in place.
function openEntryInlineEditor({ entry, hw, letter, host, display, rebuild }) {
  return openInlineEditor({
    entry,
    hw,
    letter,
    host,
    display,
    rebuild,
    setSaving: (on) => {
      ui.inlineSaving = on;
    },
  });
}

// One full group block (/word/<slug>): the group head and all its entries.
// Repainting keeps the same container, so an inline save only redraws this
// word and never resets the continuous feed.
function wordGroupUnit(grp, { letter, heading = 'h2', actions = false, feedLabel = '' } = {}) {
  const editable = canInlineEdit();
  const body = h('div', { class: 'word-body' });
  function paint() {
    body.replaceChildren(
      wordGroupContent(grp, {
        heading,
        actions,
        onEdit: editable
          ? (en, block, display) =>
              openEntryInlineEditor({
                entry: en.e,
                hw: en.hw,
                letter: en.hw.l || letter,
                host: block,
                display,
                rebuild: () => {
                  paint();
                  const blocks = [...body.querySelectorAll('.entry-block')];
                  const at = blocks.findIndex((b) => b.dataset.ord === String(en.e.ord));
                  // The first entry sits right after the word head; later
                  // entries scroll to their own card so the edited entry is visible.
                  return (at > 0 ? blocks[at] : body.querySelector('.word-head')) || body;
                },
              })
          : null,
      })
    );
  }
  paint();
  if (!feedLabel) return body;
  return h(
    'article',
    { class: 'word-feed-item' },
    h('div', { class: 'word-feed-label', text: feedLabel }),
    body
  );
}

// One full entry block (#/w/<L>/<i>). Same in-place repaint rule as a group.
function wordEntryUnit(e, letter, index, opts = {}) {
  const editable = canInlineEdit();
  const hw = headwordByKey(e.ord);
  const host = h('article', { class: 'word-entry', 'data-ord': String(e.ord) });
  const display = h('div', { class: 'word-display' });
  host.append(display);
  function paint() {
    display.hidden = false;
    host.classList.remove('is-editing');
    display.replaceChildren(
      wordEntryContent(e, letter, index, {
        ...opts,
        onEdit:
          editable && hw
            ? () =>
                openEntryInlineEditor({
                  entry: e,
                  hw,
                  letter: hw.l || letter,
                  host,
                  display,
                  rebuild: () => {
                    paint();
                    return display.querySelector('.word-head') || host;
                  },
                })
            : null,
      })
    );
  }
  paint();
  return host;
}

function renderWordGroup(route) {
  const grp = wordGroup(route.slug);
  if (!grp) {
    view.append(
      h('a', { class: 'back', href: '#/', text: '← Search' }),
      h('p', { class: 'empty', text: 'No word page for “' + route.slug + '”.' }),
      h('p', { class: 'note' }, 'Search the word, or tap a letter above.')
    );
    return;
  }

  const entries = groupEntries(grp);
  if (!entries.length) {
    view.append(h('p', { class: 'empty', text: 'No entries on this page.' }));
    return;
  }

  const letter = entries[0].hw.l;
  view.append(h('a', { class: 'back', href: '#/l/' + letter, text: '← ' + letter + ' · browse' }));
  view.append(wordGroupUnit(grp, { letter, heading: 'h1', actions: true }));

  const groups = orderedLetterGroups(letter);
  const at = groups.findIndex((g) => g.slug === grp.slug);
  if (at < 0) return;
  mountWordFeed(letter, groups, at + 1, (g) =>
    wordGroupUnit(g, {
      letter,
      heading: 'h2',
      actions: false,
      feedLabel: 'Next word · ' + letter,
    })
  );
}

function seeAlsoNode(text) {
  const tokens = splitSeeAlso(text);
  const see = h('div', { class: 'see' }, h('span', { class: 'see-label', text: 'See also' }));
  for (const t of tokens) {
    const targets = findHeadwords(t);
    if (targets.length) {
      for (const hw of targets.slice(0, 2)) {
        see.append(h('a', { href: '#/w/' + hw.l + '/' + hw.i, text: displayWord(hw) }));
      }
    } else {
      see.append(h('span', { class: 'plain', text: t }));
    }
  }
  return see;
}

/* word view ------------------------------------------------------------- */

function splitSeeAlso(text) {
  return text
    .split(/[,;]/)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean);
}

function wordEntryContent(e, letter, index, { heading = 'h2', sourceNote = false, onEdit = null } = {}) {
  const key = String(e.ord);
  const entryHw = headwordByKey(e.ord);
  const ekey = (entryHw && editKeyFor(entryHw, e)) || e.editKey || wordKey(letter, e.w);
  const ed = editFor(ekey);
  // An owner-added word has no printed 2011 entry to show as "original".
  const isAddition = Boolean(e.added || (ed && ed.is_addition));
  const edited = !isAddition && differsFromEntry(ed, e);
  const word = (ed && ed.headword) || topWord(entryHw) || e.w;
  const pron = (ed && ed.pronunciation) || e.p;
  const pos = (ed && ed.pos) || e.pos;
  const defs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : e.d || [];

  const f = frag();
  f.append(
    h(
      'div',
      { class: 'word-head' },
      h(heading, { class: 'word-title', text: word }),
      ipaRow((entryHw && entryHw.k) || word, (entryHw && entryHw.k) || word, entryHw),
      entryHw ? altLine(entryHw, true) : null,
      h(
        'div',
        { class: 'word-meta' },
        pron && pron !== word ? h('span', { class: 'word-pron', text: pron }) : null,
        pos ? h('span', { class: 'pos', text: pos }) : null,
        e.added ? h('span', { class: 'side-badge', title: 'Owner addition' }, 'added') : null
      ),
      e.added ? h('p', { class: 'note', text: e.added }) : null
    )
  );

  const grp = entryHw && groupOf(entryHw);
  if (grp) {
    const total = groupEntries(grp).length;
    if (total > 1) {
      f.append(
        h(
          'a',
          { class: 'group-link', href: wordHref(grp.slug) },
          'All ' + total + ' entries for ' + word + ' →'
        )
      );
    }
  }

  const defsEl = defsNode(defs);
  if (defsEl) f.append(defsEl);

  if (edited) {
    f.append(
      h(
        'section',
        { class: 'original' },
        h('div', { class: 'section-title' }, 'orihinal (2011)'),
        h('h2', { class: 'original-word', text: e.w }),
        h(
          'div',
          { class: 'word-meta' },
          e.p && e.p !== e.w ? h('span', { class: 'word-pron', text: e.p }) : null,
          e.pos ? h('span', { class: 'pos', text: e.pos }) : null
        ),
        defsNode(e.d || [], true),
        h('p', { class: 'note', text: 'This is the entry as it was printed in 2011. Nothing is deleted.' })
      )
    );
  }

  const imgs = imagesFor(ekey);
  if (imgs.length) {
    const g = gallery(imgs);
    if (g) f.append(g);
  }

  if (e.s) f.append(seeAlsoNode(e.s));

  const starred = stars.has(key);
  const starBtn = h(
    'button',
    { class: 'btn' + (starred ? ' starred' : ''), type: 'button', 'aria-pressed': starred ? 'true' : 'false' },
    '★',
    starred ? 'Saved' : 'Save word'
  );
  starBtn.addEventListener('click', () => {
    const now = stars.toggle(key);
    starBtn.classList.toggle('starred', now);
    starBtn.setAttribute('aria-pressed', now ? 'true' : 'false');
    starBtn.replaceChildren(document.createTextNode('★'), document.createTextNode(now ? 'Saved' : 'Save word'));
    updateNav();
    toast(now ? 'Saved to your list' : 'Removed from saved');
  });

  const shown = { w: word, p: pron, pos, d: defs, s: e.s };

  const copyBtn = h('button', { class: 'btn', type: 'button' }, '⧉', 'Copy');
  copyBtn.addEventListener('click', () => copyText(entryText(shown), 'Entry copied'));

  const shareBtn = h('button', { class: 'btn', type: 'button' }, '↗', 'Share');
  shareBtn.addEventListener('click', async () => {
    const link = location.origin + location.pathname + '#/w/' + letter + '/' + index;
    const text = word + (pos ? ` (${pos})` : '') + (defs.length ? ' — ' + defs[0].replace(/\s+/g, ' ').slice(0, 160) : '');
    if (navigator.share) {
      try {
        await navigator.share({ title: word + ' · Dicciunariu', text, url: link });
        return;
      } catch {}
    }
    copyText(`${text}\n${link}`, 'Link copied');
  });

  const actions = h('div', { class: 'actions' });
  if (onEdit) {
    const editBtn = h(
      'button',
      { class: 'btn inline-edit-btn', type: 'button', title: 'Edit this entry in place' },
      '✎',
      'Edit'
    );
    editBtn.addEventListener('click', () => onEdit());
    actions.append(editBtn);
  }
  actions.append(starBtn, copyBtn, shareBtn, spellingToggle());
  f.append(actions);
  if (sourceNote) {
    f.append(
      h('p', { class: 'note', text: 'Source: Fr. Venancio Q. Samson, Kapampangan Dictionary, Center for Kapampangan Studies, Holy Angel University, 2011.' })
    );
  }
  return f;
}

async function renderWord(route, token) {
  const { letter, index } = route;
  let arr = state.byLetter.get(letter);
  if (!arr) {
    view.append(h('p', { class: 'empty', text: 'Loading entry…' }));
    try {
      arr = await loadLetter(letter);
    } catch {
      view.replaceChildren(h('p', { class: 'empty', text: 'Could not load this entry.' }));
      return;
    }
    if (token !== ui.token) return;
    view.replaceChildren();
  }
  const e = arr[index];
  if (!e) {
    view.append(h('p', { class: 'empty', text: 'Entry not found.' }));
    return;
  }

  const key = String(e.ord);
  recent.add(key);

  view.append(h('a', { class: 'back', href: '#/l/' + letter }, '← ' + letter + ' · browse'));
  view.append(wordEntryUnit(e, letter, index, { heading: 'h1', sourceNote: true }));

  mountWordFeed(letter, arr, index + 1, (entry, i) =>
    h(
      'article',
      { class: 'word-feed-item' },
      h('div', { class: 'word-feed-label', text: 'Next word · ' + letter }),
      wordEntryUnit(entry, letter, i, { heading: 'h2', sourceNote: false })
    )
  );
}

// A cross-reference points at a real entry only. Everything else stays text.
function defNodes(text) {
  return segments(text, (word) => {
    const found = findHeadwords(word);
    return found.length ? found[0] : null;
  }).map((run) =>
    run.hw
      ? h('a', { class: 'xref', href: '#/w/' + run.hw.l + '/' + run.hw.i, text: run.text })
      : run.text
  );
}

function defsNode(defs, muted = false) {
  if (!defs || !defs.length) return null;
  if (defs.length === 1) return h('p', { class: 'defs single' + (muted ? ' muted' : '') }, ...defNodes(defs[0]));
  const ol = h('ol');
  for (const d of defs) ol.append(h('li', {}, ...defNodes(d)));
  return h('div', { class: 'defs' + (muted ? ' muted' : '') }, ol);
}

function gallery(imgs) {
  const box = h('div', { class: 'gallery' });
  for (const img of imgs) {
    const src = imageUrl(img.storage_path);
    if (!src) continue;
    const caption = img.caption || '';
    box.append(
      h(
        'button',
        {
          class: 'gallery-item',
          type: 'button',
          'aria-label': caption ? 'Open image: ' + caption : 'Open image',
          onclick: () => openZoom(src, caption),
        },
        h('img', { src, alt: caption || 'Image for this word', loading: 'lazy' })
      )
    );
  }
  if (!box.children.length) return null;
  return h('div', { class: 'gallery-wrap' }, h('div', { class: 'section-title' }, 'Images'), box);
}

function openZoom(src, caption) {
  const overlay = h(
    'div',
    { class: 'zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': caption || 'Image', tabindex: '-1' },
    h('div', { class: 'zoom-inner' }, h('img', { src, alt: caption || '' }), caption ? h('p', { class: 'zoom-caption', text: caption }) : null),
    h('button', { class: 'zoom-close', type: 'button', 'aria-label': 'Close image', onclick: () => close() }, '✕')
  );
  function onKey(ev) {
    if (ev.key === 'Escape') close();
  }
  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('zoomed');
  }
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.classList.add('zoomed');
  document.body.append(overlay);
  overlay.focus();
}

function entryText(e) {
  const lines = [e.w];
  if (e.p && e.p !== e.w) lines.push(e.p);
  if (e.pos) lines.push(e.pos);
  lines.push('');
  (e.d || []).forEach((d, i) => lines.push((e.d.length > 1 ? i + 1 + '. ' : '') + d));
  if (e.s) lines.push('', 'See also: ' + e.s);
  return lines.join('\n').trim();
}

/* starred --------------------------------------------------------------- */

async function renderStarred(token) {
  const keys = stars.all();
  const items = keys.map((k) => headwordByKey(k)).filter(Boolean);
  if (!items.length) {
    view.append(
      h('p', { class: 'lede', text: 'No saved words yet. Open any entry and tap “Save word” to keep it here.' }),
      h('p', { class: 'note' }, 'Saved words stay on this device only.'),
    );
    return;
  }
  view.append(h('div', { class: 'section-title' }, 'Saved words', h('span', { text: items.length + '' })));
  const list = h('div', { class: 'list' });
  for (const hw of items) {
    if (!state.byLetter.has(hw.l)) continue;
    list.append(headwordRow(hw));
  }
  if (!list.children.length) {
    view.append(h('p', { class: 'empty', text: 'Loading saved words…' }));
    const letters = [...new Set(items.map((hw) => hw.l))];
    await Promise.all(letters.map((l) => loadLetter(l).catch(() => null)));
    if (token !== ui.token) return;
    return renderStarred(token);
  }
  view.append(list);
}

/* poem ------------------------------------------------------------------ */

const POEM_WORD_RE = /[\p{L}]+(?:[’'\-][\p{L}]+)*/gu;
let poemPanel = null;
let poemActiveBtn = null;
let poemCleanup = null;

function closePoemPanel(restoreFocus = false) {
  if (poemCleanup) {
    poemCleanup();
    poemCleanup = null;
  }
  if (poemPanel) {
    poemPanel.remove();
    poemPanel = null;
  }
  if (poemActiveBtn) {
    const btn = poemActiveBtn;
    poemActiveBtn = null;
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) btn.focus({ preventScroll: true });
  }
}

function poemLine(text) {
  const line = h('p', { class: 'poem-line' });
  let last = 0;
  for (const m of text.matchAll(POEM_WORD_RE)) {
    if (m.index > last) line.append(document.createTextNode(text.slice(last, m.index)));
    const word = m[0];
    const btn = h(
      'button',
      { class: 'poem-word', type: 'button', 'aria-expanded': 'false', 'aria-label': word + ' — see dictionary meaning' },
      word
    );
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openPoemWord(btn, word);
    });
    line.append(btn);
    last = m.index + word.length;
  }
  if (last < text.length) line.append(document.createTextNode(text.slice(last)));
  return line;
}

function poemEntryBlock(hw) {
  const e = entryOf(hw);
  const ed = editFor(editKeyFor(hw, e));
  const posText = (ed && ed.pos) || hw.pos || (e && e.pos) || '';
  const word = (ed && ed.headword) || topWord(hw);
  const defs = ed && Array.isArray(ed.definitions) && ed.definitions.length ? ed.definitions : (e && e.d) || [];
  const kspell = hw.k || '';
  const alt = altHeadword(hw);
  const block = h('section', { class: 'poem-entry' });
  block.append(
    h(
      'div',
      { class: 'poem-entry-head' },
      h('h2', { class: 'poem-entry-word', text: word }),
      posText
        ? h('span', { class: 'pos', text: posText })
        : h('span', { class: 'poem-pos-none', text: 'part of speech not listed' })
    )
  );
  if (kspell && norm(kspell) !== norm(word) && norm(kspell) !== norm(alt || '')) {
    block.append(h('div', { class: 'poem-entry-alt' }, h('span', { text: 'K-spelling: ' }), kspell));
  }
  if (alt) block.append(h('div', { class: 'poem-entry-alt' }, h('span', { text: 'Other spelling: ' }), alt));
  const defsEl = defsNode(defs);
  block.append(defsEl || h('p', { class: 'poem-panel-empty', text: 'No definition listed.' }));
  block.append(
    h('a', { class: 'poem-entry-link', href: wordHref(hw.slug || slugFor(hw.w)) }, 'Open full dictionary entry →')
  );
  return block;
}

function placePoemPanel(panel, anchor) {
  const pad = 8;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = anchor.getBoundingClientRect();
  const width = Math.min(440, vw - pad * 2);
  panel.style.width = width + 'px';
  panel.style.maxHeight = 'none';
  panel.style.left = pad + 'px';
  panel.style.top = pad + 'px';
  const natural = panel.offsetHeight;
  const cap = Math.min(520, Math.max(180, Math.floor(vh * 0.6)));
  const spaceBelow = Math.max(0, vh - rect.bottom - pad * 2);
  const spaceAbove = Math.max(0, rect.top - pad * 2);
  const goBelow = spaceBelow >= Math.min(natural, cap) || spaceBelow >= spaceAbove;
  const avail = goBelow ? spaceBelow : spaceAbove;
  const maxH = Math.max(72, Math.min(cap, avail));
  panel.style.maxHeight = maxH + 'px';
  const height = Math.min(natural, maxH);
  const top = goBelow ? rect.bottom + pad : Math.max(pad, rect.top - height - pad);
  let left = rect.left + rect.width / 2 - width / 2;
  left = Math.max(pad, Math.min(vw - width - pad, left));
  panel.style.left = Math.round(left) + 'px';
  panel.style.top = Math.round(top) + 'px';
  panel.dataset.placement = goBelow ? 'below' : 'above';
}

function openPoemWord(btn, word) {
  const same = poemActiveBtn === btn && poemPanel;
  closePoemPanel();
  if (same) return;

  const found = findHeadwordsLoose(word);
  const matches = found.matches || [];
  const closeBtn = h('button', { class: 'poem-panel-close', type: 'button', 'aria-label': 'Close meaning' }, '✕');
  closeBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    closePoemPanel(true);
  });
  const panel = h('aside', {
    class: 'poem-panel',
    role: 'dialog',
    'aria-modal': 'false',
    'aria-label': 'Dictionary meaning for ' + word,
  });
  panel.append(
    h(
      'div',
      { class: 'poem-panel-head' },
      h(
        'div',
        { class: 'poem-panel-heading' },
        h('span', {
          class: 'poem-panel-kicker',
          text: matches.length
            ? matches.length + (matches.length === 1 ? ' dictionary entry' : ' dictionary entries')
            : 'Dictionary',
        }),
        h('strong', { class: 'poem-panel-tapped', text: word })
      ),
      closeBtn
    )
  );
  if (!matches.length) {
    panel.append(
      h('p', { class: 'poem-panel-empty', text: 'Not found in the dictionary.' }),
      h('p', { class: 'poem-panel-hint', text: 'Try another word. The poem keeps its old spelling.' })
    );
  } else {
    const body = h('div', { class: 'poem-panel-body' });
    if (found.byVariant) {
      body.append(h('p', { class: 'poem-panel-hint', text: 'Matched by old-spelling variants: “' + word + '”.' }));
    }
    for (const hw of matches) body.append(poemEntryBlock(hw));
    panel.append(body);
  }

  poemActiveBtn = btn;
  poemPanel = panel;
  btn.classList.add('is-active');
  btn.setAttribute('aria-expanded', 'true');
  view.append(panel);
  placePoemPanel(panel, btn);

  const onDocClick = (ev) => {
    if (panel.contains(ev.target) || btn.contains(ev.target)) return;
    closePoemPanel();
  };
  const onKey = (ev) => {
    if (ev.key === 'Escape') closePoemPanel(true);
  };
  const onScrollResize = () => {
    if (poemPanel && poemActiveBtn) placePoemPanel(poemPanel, poemActiveBtn);
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onScrollResize);
  window.addEventListener('scroll', onScrollResize, { passive: true });
  poemCleanup = () => {
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onScrollResize);
    window.removeEventListener('scroll', onScrollResize);
  };
  closeBtn.focus({ preventScroll: true });
}

function renderPoem() {
  const head = h(
    'header',
    { class: 'poem-head' },
    h('h1', { class: 'poem-title', id: 'poem-title', text: POEM_TITLE }),
    h('p', { class: 'poem-author', text: POEM_AUTHOR }),
    h('p', { class: 'poem-hint', text: 'Tap a word to see its meaning from the dictionary.' })
  );
  const body = frag();
  for (const stanza of POEM_STANZAS) {
    const block = h('div', { class: 'poem-stanza' });
    for (const line of stanza) block.append(poemLine(line));
    body.append(block);
  }
  view.append(
    h(
      'article',
      { class: 'poem', 'aria-labelledby': 'poem-title' },
      h('a', { class: 'back', href: '#/', text: '← Back to dictionary' }),
      head,
      body
    )
  );
}

/* about ----------------------------------------------------------------- */

function askClearData() {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const close = (ok) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      if (prev && typeof prev.focus === 'function') prev.focus();
      resolve(ok);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    const cancelBtn = h('button', { class: 'btn', type: 'button', onclick: () => close(false) }, 'Cancel');
    const confirmBtn = h('button', { class: 'btn primary', type: 'button', onclick: () => close(true) }, 'Clear');
    const overlay = h(
      'div',
      {
        class: 'clear-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': 'Clear my data',
        tabindex: '-1',
        onclick: (e) => {
          if (e.target === overlay) close(false);
        },
      },
      h(
        'div',
        { class: 'clear-card' },
        h('p', { text: 'Are you sure? This removes your searches, saved words and history from this browser.' }),
        h('div', { class: 'actions' }, cancelBtn, confirmBtn)
      )
    );
    document.addEventListener('keydown', onKey);
    document.body.append(overlay);
    confirmBtn.focus();
  });
}

async function clearMyData() {
  if (!(await askClearData())) return;
  try {
    localStorage.clear();
  } catch {}
  try {
    sessionStorage.clear();
  } catch {}
  try {
    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      await Promise.all(
        dbs.map(
          (db) =>
            db.name &&
            new Promise((resolve) => {
              const req = indexedDB.deleteDatabase(db.name);
              req.onsuccess = req.onerror = req.onblocked = () => resolve();
            })
        )
      );
    }
  } catch {}
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {}
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
      if (import.meta.env.PROD && !isNative) {
        const base = import.meta.env.BASE_URL || '/';
        await navigator.serviceWorker.register(base + 'sw.js');
        await navigator.serviceWorker.ready;
      }
    }
  } catch {}
  location.reload();
}

function renderAbout() {
  const wrap = frag();
  wrap.append(
    h(
      'div',
      { class: 'prose' },
      h('h1', { text: 'About this dictionary' }),
      h('p', {
        text: 'Dicciunariu is a free, installable dictionary of Kapampángan with English definitions. It has no account, no login and no ads. It works offline after your first visit.',
      }),
      h('h2', { text: 'How to use' }),
      h(
        'ol',
        { class: 'steps' },
        h('li', {}, 'Type a Kapampangan word. Suggestions appear as you type and ignore accents, so “asa” finds “asá”.'),
        h('li', {}, 'Press ', h('span', { class: 'kbd', text: 'Enter' }), ' to search an English word. Entries whose definitions contain that word are listed, with the match marked.'),
        h('li', {}, 'Tap a letter in the A–Z bar to browse a letter. Tap a word to open the full entry.'),
        h('li', {}, 'On a word page, scroll down to read the next word of the same letter as a full entry.'),
        h('li', {}, 'Tap “Save word” to keep a word on this device. Your saved words, recent searches and recently viewed words stay on your device only.'),
        h('li', {}, 'To install: open the browser menu and choose “Add to Home screen” (or “Install app”).')
      ),
      h('h2', { text: 'Android app' }),
      h(
        'p',
        {},
        'The same dictionary works on Android with no internet. ',
        h(
          'a',
          { href: ROOT + 'downloads/Dicciunariu-debug.apk', download: 'Dicciunariu-debug.apk' },
          'Download the Android app (debug build)'
        ),
        '.'
      ),
      h('h2', { text: 'Orthography' }),
      h('p', {
        text: 'This dictionary uses the hybrid CA-KE-KI-CO-CU orthography of Venancio Samson. Diacritics mark long vowels and glottal stops (for example á, â, à). Spellings, accents and typos are kept exactly as the author wrote them.',
      }),
      h('p', {
        text: 'A normalized K spelling appears as “Other spelling” when it differs. K writes k for the old c before a, o, u and for qu before e, i; ce and ci become se and si. The letter ñ is not converted automatically: it can be an OCR error for n, the old Kapampangan velar nasal (ng), or the Spanish palatal nasal (ny).',
      }),
      h(
        'p',
        {},
        'Accents carry meaning. One spelling can be several words: ',
        h('b', { text: 'Másakit ku' }),
        ' (I am sick), ',
        h('b', { text: 'Masákit ya' }),
        ' (it is difficult), and ',
        h('b', { text: 'Masakít ya' }),
        ' (it is painful). Search ignores accents, but the entries keep them.'
      ),
      h(
        'p',
        {},
        h('a', { href: '#/pronunciation' }, 'Pronunciation and diacritics guide'),
        ', with the works of the linguists who documented them.'
      ),
      h('h2', { text: 'Literature' }),
      h(
        'p',
        {},
        'Read ',
        h('a', { href: '/sintang-cayanacan' }, 'Sintang Cayanacan'),
        ' by Diosdado P. Macapagal, in the original spelling.'
      ),
      h('h2', { text: 'Credits' }),
      h('p', {
        text: 'Samson, Venancio Q. Kapampangan Dictionary. Angeles City: Holy Angel University Press for the Juan D. Nepomuceno Center for Kapampangan Studies, Holy Angel University, 2011. ISBN 978-971-0546-07-7.',
      }),
      h('p', {
        text: 'Source: Fr. Venancio Q. Samson, Kapampangan Dictionary, Center for Kapampangan Studies, Holy Angel University, 2011.',
      }),
      h('p', {
        text: 'Pending permission from the Center for Kapampangan Studies',
      }),
      h('p', {
        text: "Kapampangan entries from Fr. Venancio Q. Samson's translation of Bergaño's Vocabulario",
      }),
      h('p', {
        text: 'This site is for study and research of the Kapampángan language. It is an independent, non-commercial site. The developers are not liable for any misuse of the content.',
      }),
      h('h2', { text: 'Privacy' }),
      h('p', {
        text: 'There is no server and no analytics. Your searches, saved words and history are stored in this browser only. Clearing site data removes them. The button below clears data for this app only.',
      }),
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'btn', type: 'button', onclick: clearMyData }, 'Clear my data')
      ),
      h('p', { class: 'note' }, 'Back to ', h('a', { href: '#/' }, 'search'), '.')
    )
  );
  view.append(wrap);
}

/* wiring ---------------------------------------------------------------- */

let searchTimer;
input.addEventListener('input', () => {
  ui.query = input.value;
  ui.expanded = false;
  clearBtn.hidden = !input.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const target = currentSearchHash(input.value);
    typingInSearch = true;
    if (parseRoute().name !== 'home') {
      // Any page: typing opens the results, and Back returns to that page.
      location.hash = target;
    } else {
      window.history.replaceState(null, '', target);
      render();
    }
  }, 35);
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    history.add(q);
    ui.expanded = true;
    const target = currentSearchHash(q);
    if (parseRoute().name !== 'home') {
      location.hash = target;
    } else {
      window.history.replaceState(null, '', target);
      render();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  } else if (e.key === 'Escape') {
    input.value = '';
    ui.query = '';
    clearBtn.hidden = true;
    if (location.hash !== '#/') window.history.replaceState(null, '', '#/');
    render();
  }
});

clearBtn.addEventListener('click', () => {
  input.value = '';
  ui.query = '';
  ui.expanded = false;
  clearBtn.hidden = true;
  input.focus();
  if (location.hash !== '#/' && location.hash !== '') window.history.replaceState(null, '', '#/');
  render();
});

window.addEventListener('hashchange', render);
window.addEventListener('popstate', render);

// Word links are real paths (/word/abang) but open without a full reload.
document.addEventListener('click', (ev) => {
  if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest && ev.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#')) return;
  let u;
  try {
    u = new URL(a.href, location.href);
  } catch {
    return;
  }
  const appPath =
    /^\/word\//.test(u.pathname) ||
    /^\/translate(\/test)?\/?$/.test(u.pathname) ||
    /^\/sintang-cayanacan\/?$/.test(u.pathname);
  if (u.origin !== location.origin || !appPath) return;
  ev.preventDefault();
  window.history.pushState(null, '', u.pathname + u.search);
  render();
});

for (const brand of document.querySelectorAll('a.brand')) {
  brand.addEventListener('click', () => {
    ui.query = '';
    ui.expanded = false;
    input.value = '';
    clearBtn.hidden = true;
    if (location.hash !== '#/') window.history.replaceState(null, '', ROOT + location.search + '#/');
    if (location.hash === '#/' || location.hash === '') render();
  });
}

sb.subscribe(() => updateNav());

onChange(() => {
  if (!state.ready) return;
  clearTimeout(window.__refresh);
  // An inline save repaints just its own word block, and an open inline
  // editor must not be wiped out by a background edit refresh.
  if (ui.inlineSaving || inlineEditorOpen()) return;
  window.__refresh = setTimeout(() => {
    if (ui.inlineSaving || inlineEditorOpen()) return;
    const r = parseRoute();
    if (r.name === 'word' || r.name === 'word-group' || r.name === 'starred' || r.name === 'letter') render();
    else if (r.name === 'home' && ui.query.trim()) render();
  }, 220);
});

// Saved words from before the split-by-entry data used "L|word" keys.
// Move them to the entry number of the first matching entry.
function migrateSavedKeys() {
  const upgrade = (key) => {
    if (headwordByKey(key)) return String(key);
    const s = String(key);
    const bar = s.indexOf('|');
    if (bar === -1) return s;
    const arr = state.byLetter.get(s.slice(0, bar).toUpperCase()) || [];
    const w = s.slice(bar + 1).toLowerCase();
    const match = arr.find((e) => e.w.toLowerCase() === w);
    return match ? String(match.ord) : s;
  };
  const saved = stars.all();
  const next = [...new Set(saved.map(upgrade))];
  if (next.length !== saved.length || next.some((k, i) => k !== saved[i])) stars.replace(next);
  const seen = recent.all();
  const nextSeen = [...new Set(seen.map(upgrade))];
  if (nextSeen.length !== seen.length || nextSeen.some((k, i) => k !== seen[i])) recent.replace(nextSeen);
}

async function boot() {
  try {
    await loadIndex();
  } catch (e) {
    view.append(h('p', { class: 'empty', text: 'Could not load the dictionary data. Check your connection, then reload.' }));
    return;
  }
  migrateSavedKeys();
  const trNav = document.getElementById('nav-translate');
  if (trNav && isNative) trNav.setAttribute('href', '#/translate');
  ui.query = input.value = '';
  render();
  // The dictionary is in the bundle, so search works with no network. The
  // admin's corrections come from Supabase: the saved copy shows at once, then
  // a fresh copy arrives when there is a connection.
  loadEdits().catch(() => {});
  if (!isNative) refreshBlogLink().catch(() => {});
  if (isNative) {
    window.addEventListener('online', () => {
      loadEdits(true).catch(() => {});
    });
  }
  // Load the rest of the dictionary quietly for English search and offline use.
  const start = () => preloadAll();
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1500 });
  else setTimeout(start, 600);
}

boot();

// Android back button: clear a search, then go back one view, then leave the
// app from the home view.
onBack(({ exit }) => {
  const route = currentRoute || parseRoute();
  const home = route.name === 'home' || route.name === 'es-home';
  if (home) {
    if (ui.query.trim()) {
      input.value = '';
      ui.query = '';
      ui.expanded = false;
      clearBtn.hidden = true;
      if (location.hash !== '#/' && location.hash !== '') window.history.replaceState(null, '', '#/');
      render();
      return;
    }
    exit();
    return;
  }
  if (window.history.length > 1) window.history.back();
  else {
    window.history.replaceState(null, '', '#/');
    render();
  }
});

if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL || '/';
    navigator.serviceWorker.register(base + 'sw.js').catch(() => {});
  });
}
