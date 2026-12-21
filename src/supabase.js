// Very small Supabase client: Auth, PostgREST and Storage over fetch.
// Only the public anon key is used. Every write is checked by Row Level
// Security in Postgres, so a signed-out visitor cannot change anything.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const SESSION_KEY = 'dic.sb.session.v1';
const base = (SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anon = (SUPABASE_ANON_KEY || '').trim();
const TIMEOUT = 12000;

const looksLikePlaceholder = /(your-project|your_|YOUR_|placeholder|example\.com|xxxx)/i;

const ready = Boolean(
  /^https?:\/\//.test(base) && anon.length > 20 && !looksLikePlaceholder.test(base) && !looksLikePlaceholder.test(anon)
);

// True only when a real project URL and anon key are in supabase-config.js.
export function configured() {
  return ready;
}

let session = readSession();
const listeners = new Set();

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.access_token ? s : null;
  } catch {
    return null;
  }
}

function setSession(next) {
  session = next && next.access_token ? next : null;
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
  for (const fn of listeners) {
    try {
      fn();
    } catch {}
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function signedIn() {
  return Boolean(session && session.access_token);
}

export function adminEmail() {
  return (session && session.user && session.user.email) || '';
}

async function req(path, init = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    return await fetch(base + path, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fail(res) {
  let msg = 'Request failed (' + res.status + ').';
  try {
    const j = await res.json();
    msg = j.message || j.error_description || j.error || j.msg || j.hint || msg;
  } catch {}
  throw new Error(msg);
}

function assertReady() {
  if (!ready) throw new Error('Supabase is not set up yet.');
}

async function storeToken(data) {
  if (!data || !data.access_token) throw new Error('Supabase did not return a session.');
  setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
    user: data.user || (session && session.user) || null,
  });
}

export async function signIn(email, password) {
  assertReady();
  const res = await req('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) await fail(res);
  const data = await res.json();
  await storeToken(data);
  return data.user;
}

export async function signOut() {
  if (session && ready) {
    try {
      await req('/auth/v1/logout', {
        method: 'POST',
        headers: { apikey: anon, Authorization: 'Bearer ' + session.access_token },
      });
    } catch {}
  }
  setSession(null);
}

export async function changePassword(newPassword) {
  assertReady();
  const res = await req('/auth/v1/user', {
    method: 'PUT',
    headers: await headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ password: newPassword }),
  });
  if (!res.ok) await fail(res);
  return res.json();
}

async function refreshSession() {
  if (!session || !session.refresh_token) return false;
  const res = await req('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!res.ok) {
    setSession(null);
    return false;
  }
  const data = await res.json();
  await storeToken(data);
  return true;
}

async function bearer() {
  if (!session) return anon;
  const expires = (session.expires_at || 0) * 1000;
  if (expires && expires - 60000 > Date.now()) return session.access_token;
  const ok = await refreshSession().catch(() => false);
  return ok && session ? session.access_token : anon;
}

async function headers(extra = {}) {
  return { apikey: anon, Authorization: 'Bearer ' + (await bearer()), ...extra };
}

/* PostgREST ------------------------------------------------------------- */

export async function select(table, query = 'select=*') {
  assertReady();
  const res = await req(`/rest/v1/${table}?${query}`, {
    headers: await headers({ Accept: 'application/json' }),
  });
  if (!res.ok) await fail(res);
  return res.json();
}

export async function insert(table, row) {
  assertReady();
  const res = await req(`/rest/v1/${table}`, {
    method: 'POST',
    headers: await headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(Array.isArray(row) ? row : [row]),
  });
  if (!res.ok) await fail(res);
  return res.json();
}

export async function upsert(table, row, onConflict) {
  assertReady();
  const q = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
  const res = await req(`/rest/v1/${table}${q}`, {
    method: 'POST',
    headers: await headers({
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    }),
    body: JSON.stringify(Array.isArray(row) ? row : [row]),
  });
  if (!res.ok) await fail(res);
  return res.json();
}

export async function update(table, filter, patch) {
  assertReady();
  const res = await req(`/rest/v1/${table}?${filter}`, {
    method: 'PATCH',
    headers: await headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(patch),
  });
  if (!res.ok) await fail(res);
  return res.json();
}

export async function remove(table, filter) {
  assertReady();
  const res = await req(`/rest/v1/${table}?${filter}`, {
    method: 'DELETE',
    headers: await headers({ Prefer: 'return=minimal' }),
  });
  if (!res.ok) await fail(res);
  return true;
}

/* Storage --------------------------------------------------------------- */

export async function upload(bucket, path, file) {
  assertReady();
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const res = await req(`/storage/v1/object/${bucket}/${encoded}`, {
    method: 'POST',
    headers: await headers({
      'Content-Type': file.type || 'application/octet-stream',
      'cache-control': '31536000',
      'x-upsert': 'false',
    }),
    body: file,
  });
  if (!res.ok) await fail(res);
  return path;
}

export async function removeObjects(bucket, paths) {
  assertReady();
  const res = await req(`/storage/v1/object/${bucket}`, {
    method: 'DELETE',
    headers: await headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: paths }),
  });
  if (!res.ok) await fail(res);
  return true;
}

/* Blog link ------------------------------------------------------------- */

// True when at least one post is published. Cached for 5 minutes so the
// dictionary does not ask again on every navigation.
export async function hasPublishedPosts(force = false) {
  if (!ready) return false;
  if (!force) {
    try {
      const raw = sessionStorage.getItem('dic.blog.has.v1');
      if (raw) {
        const cached = JSON.parse(raw);
        if (Date.now() - cached.t < 5 * 60 * 1000) return Boolean(cached.has);
      }
    } catch {}
  }
  try {
    const rows = await select('posts', 'select=slug&published=eq.true&limit=1');
    const has = Array.isArray(rows) && rows.length > 0;
    try {
      sessionStorage.setItem('dic.blog.has.v1', JSON.stringify({ t: Date.now(), has }));
    } catch {}
    return has;
  } catch {
    return false;
  }
}

export function publicUrl(bucket, path) {
  if (!ready || !path) return '';
  const encoded = String(path).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return `${base}/storage/v1/object/public/${bucket}/${encoded}`;
}
