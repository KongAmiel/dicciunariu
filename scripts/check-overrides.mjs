// Audit: SPEAK_OVERRIDES keys should map to real dictionary spellings or
// owner corrections; RECORDED_AUDIO clips must exist and be in the SW shell.
// Run: node scripts/check-overrides.mjs
import fs from 'node:fs';

const rows = JSON.parse(fs.readFileSync('public/data/kapampangan-runtime.json', 'utf8'));
const speechSource = fs.readFileSync('src/speech.js', 'utf8');
const swSource = fs.readFileSync('public/sw.js', 'utf8');

// Same normalization as ttsRespelling/resolveSpeech: strip diacritics, lower.
const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

// Shared first-word stem: "kartília, gartília" -> "kartilia", "kapâ mù" -> "kapa".
const stem = (s) => norm(s).split(/[(\[,;/|,]/)[0].trim();

const words = new Set();
const stems = new Set();
for (const r of rows) {
  if (!Array.isArray(r)) continue;
  for (const v of [r[3], r[10]]) {
    if (!v) continue;
    words.add(norm(v));
    stems.add(stem(v));
  }
}

// Owner correction records live in supabase/migrations SQL; accept their
// headword_orig / headword values too.
const corrections = new Set();
if (fs.existsSync('supabase/migrations')) {
  for (const f of fs.readdirSync('supabase/migrations')) {
    if (!f.endsWith('.sql')) continue;
    const sql = fs.readFileSync(`supabase/migrations/${f}`, 'utf8');
    for (const m of sql.matchAll(/\(\s*'[^']+'\s*,\s*'([A-Z])'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'/g)) {
      corrections.add(norm(m[2]));
      corrections.add(norm(m[3]));
    }
    for (const m of sql.matchAll(/'([^']+)'\s*,\s*'[A-Z]'\s*,\s*'([^']*)'\s*,\s*'([^']*)'/g)) {
      corrections.add(norm(m[2]));
      corrections.add(norm(m[3]));
    }
  }
}

const overBlock = speechSource.match(/const SPEAK_OVERRIDES = \{([\s\S]*?)\n\};/);
if (!overBlock) throw new Error('SPEAK_OVERRIDES block not found');
const overKeys = [];
for (const m of overBlock[1].matchAll(/^\s*(?:'([^']+)'|"([^"]+)")\s*:\s*\{/gm)) {
  overKeys.push(m[1] || m[2]);
}

const problems = [];
const unmatched = [];
for (const key of overKeys) {
  const n = norm(key);
  const st = stem(key);
  if (!words.has(n) && !stems.has(st) && !corrections.has(n) && !corrections.has(st)) {
    unmatched.push(key);
  }
}

// RECORDED_AUDIO files must exist and be in the SW shell.
const audioBlock = speechSource.match(/const RECORDED_AUDIO = \{([\s\S]*?)\n\};/);
if (!audioBlock) throw new Error('RECORDED_AUDIO block not found');
let clipCount = 0;
for (const m of audioBlock[1].matchAll(/'([^']+)':\s*'([^']+)'/g)) {
  const [, word, urlPath] = m;
  clipCount += 1;
  if (!fs.existsSync(`public${urlPath}`)) problems.push(['missing clip file', word, urlPath]);
  if (!swSource.includes(`'${urlPath}'`)) problems.push(['missing from SHELL_FILES', word, urlPath]);
}

console.log(`SPEAK_OVERRIDES keys: ${overKeys.length}`);
console.log(`RECORDED_AUDIO clips: ${clipCount}`);
console.log(`correction spellings collected: ${corrections.size}`);
console.log(`override keys with no dictionary/correction match (informational): ${unmatched.length}`);
for (const u of unmatched.slice(0, 40)) console.log('  unmatched:', u);
console.log(`problems: ${problems.length}`);
for (const p of problems) console.log('  ' + p.join(' | '));
if (problems.length) process.exit(1);
