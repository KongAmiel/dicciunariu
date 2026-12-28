// Submit URLs to IndexNow (Bing & other participating search engines).
// Usage:
//   node scripts/indexnow-submit.mjs <key> [--limit N] [--offset N] [--batch N] [--dry]
// Reads dist-vercel/sitemap.xml (all <loc> URLs), posts in batches.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const key = args[0];
if (!key) { console.error('Usage: node scripts/indexnow-submit.mjs <key> [--limit N] [--offset N] [--batch N]'); process.exit(1); }
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? Number(args[i + 1]) : def; };
const limit = opt('limit', 10000);
const offset = opt('offset', 0);
const batchSize = Math.min(opt('batch', 500), 10000);
const dry = args.includes('--dry');
const HOST = 'kapampangan.vercel.app';
const KEY_LOCATION = `https://${HOST}/${key}.txt`;

const sitemap = fs.readFileSync(path.resolve('dist-vercel/sitemap.xml'), 'utf8');
const all = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const priority = (u) => {
  if (u === `https://${HOST}/`) return 0;
  if (u === `https://${HOST}/translate` || u === `https://${HOST}/sintang-cayanacan`) return 1;
  if (u.includes('/letter/')) return 2;
  return 3;
};
const ordered = all.map((u, i) => ({ u, i })).sort((a, b) => priority(a.u) - priority(b.u) || a.i - b.i).map((x) => x.u);
const picked = ordered.slice(offset, offset + limit);
console.log(`sitemap urls: ${all.length}; submitting: ${picked.length} (offset ${offset}, limit ${limit})`);
if (dry) { console.log(picked.slice(0, 5).join('\n')); process.exit(0); }

let ok = 0, fail = 0;
for (let i = 0; i < picked.length; i += batchSize) {
  const urlList = picked.slice(i, i + batchSize);
  const body = JSON.stringify({ host: HOST, key, keyLocation: KEY_LOCATION, urlList });
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body,
      signal: AbortSignal.timeout(30000),
    });
    const text = await res.text().catch(() => '');
    console.log(`batch ${i / batchSize + 1}: ${res.status} ${text.slice(0, 120)} (${urlList.length} urls)`);
    if (res.ok) ok += urlList.length; else fail += urlList.length;
  } catch (err) {
    console.log(`batch ${i / batchSize + 1}: ERROR ${err.message}`);
    fail += urlList.length;
  }
  await new Promise((r) => setTimeout(r, 400));
}
console.log(`done: ok=${ok} fail=${fail}`);
