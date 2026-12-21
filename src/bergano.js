// Spanish ⇄ Kapampangan side: the Bergano Vocabulario, read from a local file.
// The file is made once at build time by scripts/fetch-bergano.mjs, so the app
// never talks to Supabase for this data.
import { url, norm } from './data.js';

export const bergano = { ready: false, rows: [] };

const idx = []; // { i, page, es, kp, nes, nkparts, letter }
const byLetter = new Map();
let loading = null;

export function loadBergano() {
  if (bergano.ready) return Promise.resolve(bergano);
  if (loading) return loading;
  loading = fetch(url('data/bergano.json'), { cache: 'force-cache' })
    .then((r) => {
      if (!r.ok) throw new Error('bergano ' + r.status);
      return r.json();
    })
    .then((rows) => {
      build(rows);
      bergano.ready = true;
      return bergano;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

// Spanish alphabet order, with Ñ after N. Anything else goes under '#'.
const ORDER = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ#';
const ACCENTS = { Á: 'A', À: 'A', Ä: 'A', É: 'E', È: 'E', Ë: 'E', Í: 'I', Ì: 'I', Ï: 'I', Ó: 'O', Ò: 'O', Ö: 'O', Ú: 'U', Ù: 'U', Ü: 'U' };

function letterOf(es) {
  const c = String(es).trim().charAt(0).toUpperCase();
  if (c === 'Ñ') return 'Ñ';
  const base = ACCENTS[c] || c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[A-Z]$/.test(base) ? base : '#';
}

function splitKp(kp) {
  return String(kp || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function build(rows) {
  bergano.rows = Array.isArray(rows) ? rows : [];
  idx.length = 0;
  byLetter.clear();
  for (let i = 0; i < bergano.rows.length; i++) {
    const t = bergano.rows[i];
    if (!Array.isArray(t)) continue;
    const [page, es, kp] = t;
    const letter = letterOf(es);
    const rec = {
      i,
      page: Number(page),
      es: String(es || ''),
      kp: String(kp || ''),
      nes: norm(String(es || '')),
      nkparts: splitKp(kp).map(norm),
      letter,
    };
    idx.push(rec);
    if (!byLetter.has(letter)) byLetter.set(letter, []);
    byLetter.get(letter).push(rec);
  }
}

export function bRows() {
  return bergano.rows;
}

export function bLetters() {
  const out = [];
  for (const letter of ORDER) {
    const arr = byLetter.get(letter);
    if (arr && arr.length) out.push({ letter, count: arr.length });
  }
  return out;
}

export function bLetterRows(letter) {
  return byLetter.get(String(letter || '').toUpperCase()) || [];
}

export function bCount() {
  return idx.length;
}

function rankOf(n, nq) {
  if (!n) return -1;
  if (n === nq) return 0;
  if (n.startsWith(nq)) return 1;
  if (n.includes(nq)) return 2;
  return -1;
}

// One search covers both sides. A Spanish headword match and a Kapampangan
// equivalent match rank equally; each hit says which side it matched.
export function bSearch(query, limit = 60) {
  const nq = norm(String(query || '').trim());
  if (!nq) return [];
  const out = [];
  for (const rec of idx) {
    const re = rankOf(rec.nes, nq);
    let rk = -1;
    for (const part of rec.nkparts) {
      const r = rankOf(part, nq);
      if (r !== -1 && (rk === -1 || r < rk)) rk = r;
    }
    if (re === -1 && rk === -1) continue;
    const rank = re === -1 ? rk : rk === -1 ? re : Math.min(re, rk);
    const side = re !== -1 && (rk === -1 || re <= rk) ? 'es' : 'kp';
    out.push({ i: rec.i, page: rec.page, es: rec.es, kp: rec.kp, rank, side });
  }
  out.sort((a, b) => a.rank - b.rank || a.es.length - b.es.length || a.es.localeCompare(b.es) || a.page - b.page);
  return out.slice(0, limit);
}
