// Verifies the global IPA rules, including the owner-confirmed open penult a.
// Run: node scripts/test-g2p.mjs
import fs from 'node:fs';
import { ipa } from '../src/g2p.js';

const cases = [
  ['papák', 'paː.ˈpaːk'],
  ['kabúd', 'kaː.ˈbuːd'],
  ['karát', 'kaː.ˈraːt'],
  ['abú', 'aː.ˈbuː'],
  ['patakál', 'pə.taː.ˈkaːl'],
  ['animál', 'ə.ni.ˈmaːl'],
  ['bába', 'ˈbaː.bə'],
  ['babâ', 'bə.ˈbaːʔ'],
  ['bábâ', 'ˈbaː.ˈbaːʔ'],
  ['ábut', 'ˈaː.but'],
  ['kawáli', 'kə.ˈwaː.li'],
  ['salabadiúc', 'sə.lə.bə.di.ˈuːk'],
  ['sangguní', 'saŋ.ɡu.ˈniː'],
  ['lipúru', 'li.ˈpuː.ru'],
  ['gangréna', 'ɡaŋ.ˈɡrɛː.nə'],
];

let failed = 0;
for (const [word, expected] of cases) {
  const got = ipa(word);
  if (got !== expected) {
    failed += 1;
    console.error(`FAIL ${word}: expected /${expected}/, got /${got}/`);
  }
}

// Corpus invariant: schwa is always real short, never long /əː/.
const rows = JSON.parse(fs.readFileSync('public/data/kapampangan-runtime.json', 'utf8'));
let checked = 0;
let longSchwa = 0;
for (const row of rows) {
  const k = row[10];
  if (!k) continue;
  checked += 1;
  if (ipa(k).includes('əː')) {
    longSchwa += 1;
    if (longSchwa <= 5) console.error(`FAIL long schwa in ${row[0]} ${k}: /${ipa(k)}/`);
  }
}

if (failed || longSchwa) {
  console.error(`${failed} IPA case failures, ${longSchwa} long-schwa rows`);
  process.exit(1);
}
console.log(`PASS ${cases.length}/${cases.length} IPA cases; ${checked} headwords checked, 0 long schwa`);
