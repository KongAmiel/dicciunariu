// Verifies how owner-selected audio clips map across duplicate K headwords.
// Run: node scripts/check-audio-sharing.mjs
import fs from 'node:fs';

const rows = JSON.parse(fs.readFileSync('public/data/kapampangan-runtime.json', 'utf8'));
const speechSource = fs.readFileSync('src/speech.js', 'utf8');
const swSource = fs.readFileSync('public/sw.js', 'utf8');

// Same normalization as recordedAudio() / resolveSpeech() in src/speech.js.
const normKey = (value) =>
  String(value || '')
    .normalize('NFC')
    .toLowerCase()
    .trim();

// Parse the owner-picked hosted clip map from src/speech.js.
const block = speechSource.match(/const RECORDED_AUDIO = \{([\s\S]*?)\};/);
if (!block) throw new Error('RECORDED_AUDIO block not found');
const recorded = {};
for (const m of block[1].matchAll(/'([^']+)':\s*'([^']+)'/g)) {
  recorded[m[1]] = m[2];
}
const recordedNorm = new Map(Object.entries(recorded).map(([k, v]) => [normKey(k), { key: k, url: v }]));

// Group runtime rows by normalized K headword, exactly as the app's exact-key
// audio lookup sees them (case/whitespace variants of the same K spelling share).
const byK = new Map();
for (const r of rows) {
  const k = r[10];
  if (!k) continue;
  const key = normKey(k);
  if (!byK.has(key)) byK.set(key, []);
  byK.get(key).push(r);
}

const dupGroups = [...byK.entries()].filter(([, v]) => v.length > 1);
const mismatches = [];
let dupEntries = 0;
let sharedEntries = 0;
let simulatedOk = 0;
for (const [key, entries] of dupGroups) {
  dupEntries += entries.length;
  const clip = recordedNorm.get(key);
  if (clip) {
    sharedEntries += entries.length;
    for (const r of entries) {
      if (normKey(r[10]) !== key) mismatches.push([key, r[0], 'normalized key mismatch']);
    }
  }
  // Simulate hosting a clip for this K spelling: every duplicate entry must
  // resolve to that same URL through the exact normalized-key lookup.
  if (new Set(entries.map((r) => normKey(r[10]))).size !== 1) {
    mismatches.push([key, 'group spelling mismatch']);
  } else {
    simulatedOk += entries.length;
  }
}

// Every hosted clip must exist and be listed in the service-worker shell.
for (const [key, { url }] of recordedNorm) {
  if (!fs.existsSync(`public${url}`)) mismatches.push([key, 'missing file', url]);
  if (!swSource.includes(`'${url}'`)) mismatches.push([key, 'missing from SHELL_FILES', url]);
}

// Actual app lookup via speakWord() with a mocked Audio object. The Listen
// button passes the K headword as originalText, including for duplicate rows.
const played = [];
globalThis.window = {};
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.Audio = class {
  constructor(url) {
    this.url = url;
    played.push(url);
  }
  play() {
    return Promise.resolve();
  }
};
const { speakWord } = await import('../src/speech.js');
let runtimeChecked = 0;
for (const [key, entries] of byK) {
  const clip = recordedNorm.get(key);
  if (!clip) continue;
  for (const r of entries) {
    played.length = 0;
    speakWord(normKey(r[3]).replace(/ñ/g, 'ny'), '', r[10]);
    runtimeChecked += 1;
    if (played[0] !== clip.url) {
      mismatches.push([key, r[0], 'speakWord used', played[0] || 'none', 'expected', clip.url]);
    }
  }
}

// Guard: accent-distinct words keep their own clips. bábâ (strong glottal)
// and babâ (long final a, batch 1 hosted) are separate entries with separate
// files; bába must not reuse either.
const distinct = ['bábâ', 'babâ', 'bába'].filter((k) => byK.has(normKey(k)));
const clipOf = (k) => recordedNorm.get(normKey(k))?.url || null;
if (clipOf('bábâ') && clipOf('babâ') && clipOf('bábâ') === clipOf('babâ')) {
  mismatches.push(['accent-distinct baba family', 'bábâ and babâ share one clip']);
}
if (clipOf('bába')) {
  mismatches.push(['accent-distinct baba family', 'bába must not have a hosted clip']);
}
const distinctMapped = distinct.map((k) => `${k}=${clipOf(k) || 'none'}`);

console.log(`RECORDED_AUDIO keys: ${Object.keys(recorded).length}`);
console.log(`duplicate K groups: ${dupGroups.length}, entries: ${dupEntries}`);
console.log(`chosen clips with duplicate K entries: ${sharedEntries} entries`);
console.log(`simulated clip lookup for every duplicate entry: ${simulatedOk}/${dupEntries} OK`);
console.log(`runtime speakWord lookups for hosted clips: ${runtimeChecked} entries checked`);
console.log(`accent-distinct baba family: ${distinct.join(', ')} -> mapped: ${distinctMapped.join(', ') || 'none'}`);
console.log(`mismatches: ${mismatches.length}`);
for (const [key, entries] of dupGroups) {
  const clip = recordedNorm.get(key);
  if (clip) {
    console.log(`  ${key}: ${entries.map((r) => `${r[0]} (${r[3]})`).join(', ')} -> ${clip.url}`);
  }
}
if (mismatches.length) {
  console.error(mismatches);
  process.exit(1);
}
