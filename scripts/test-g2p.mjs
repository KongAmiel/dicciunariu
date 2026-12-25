// Verifies the global IPA rules, including the owner-confirmed open penult a.
// Run: node scripts/test-g2p.mjs
import fs from 'node:fs';
import { ipa } from '../src/g2p.js';
import { ttsRespelling } from '../src/speech.js';

const cases = [
  ['papák', 'paː.ˈpaːk'],
  ['kabúd', 'kaː.ˈbuːd'],
  ['karát', 'kə.ˈraːt'],
  ['kabúg', 'kə.ˈbuːɡ'],
  ['abú', 'ə.ˈbuː'],
  ['patakál', 'pə.taː.ˈkaːl'],
  ['animál', 'ə.ni.ˈmaːl'],
  ['carat', 'kə.ˈraːt'],
  ['cabug', 'kə.ˈbuːɡ'],
  ['abu', 'ə.ˈbuː'],
  ['gangrena', 'ɡaŋ.ˈɡrɛː.nə'],
  ['bába', 'ˈbaː.bə'],
  ['babâ', 'bə.ˈbaːʔ'],
  ['bábâ', 'ˈbaː.ˈbaːʔ'],
  ['ábut', 'ˈaː.but'],
  ['kawáli', 'kə.ˈwaː.li'],
  ['salabadiúc', 'sə.lə.bə.di.ˈuːk'],
  ['sangguní', 'saŋ.ɡu.ˈniː'],
  ['lipúru', 'li.ˈpuː.ru'],
  ['gangréna', 'ɡaŋ.ˈɡrɛː.nə'],
  ['kongrésu', 'koŋ.ˈɡrɛː.su'],
  ['ingrátu', 'iŋ.ˈɡraː.tu'],
  ['engranáhe', 'ɛŋ.ɡrə.ˈnaː.hi'],
  ['agresívu', 'ə.ɡrɛ.ˈsiː.u'],
  ['prográma', 'pro.ˈɡraː.mə'],
  ['konsagrá', 'kon.saː.ˈɡraː'],
  ['négra', 'ˈnɛː.ɡrə'],
  ['Ungría', 'uŋ.ˈɡriː.ə'],
];

let failed = 0;
for (const [word, expected] of cases) {
  const got = ipa(word);
  if (got !== expected) {
    failed += 1;
    console.error(`FAIL ${word}: expected /${expected}/, got /${got}/`);
  }
}

// "ngr" headwords are respelled ng-gr for Google fil so the online voice says
// a hard /gr/; plain "gr" words are unchanged.
const ttsCases = [
  ['kongrésu', 'kong-grésu'],
  ['ingrátu', 'ing-grátu'],
  ['engranáhe', 'eng-granáhe'],
  ['Ungría', 'ung-gría'],
  ['agresívu', 'agresívu'],
  ['prográma', 'prográma'],
];
let ttsFailed = 0;
for (const [word, expected] of ttsCases) {
  const got = ttsRespelling(word);
  if (got !== expected) {
    ttsFailed += 1;
    console.error(`FAIL TTS ${word}: expected "${expected}", got "${got}"`);
  }
}

// Corpus invariants: schwa is always real short, never long /əː/; every
// K headword with "gr" (plain or in "ngr") keeps /ɡr/ together as an onset.
const rows = JSON.parse(fs.readFileSync('public/data/kapampangan-runtime.json', 'utf8'));
let checked = 0;
let longSchwa = 0;
let badGr = 0;
for (const row of rows) {
  const k = row[10];
  if (!k) continue;
  checked += 1;
  const got = ipa(k);
  if (got.includes('əː')) {
    longSchwa += 1;
    if (longSchwa <= 5) console.error(`FAIL long schwa in ${row[0]} ${k}: /${got}/`);
  }
  if (/gr/i.test(k) && !got.includes('ɡr')) {
    badGr += 1;
    if (badGr <= 10) console.error(`FAIL hard /gr/ missing in ${row[0]} ${k}: /${got}/`);
  }
}

if (failed || ttsFailed || longSchwa || badGr) {
  console.error(`${failed} IPA case failures, ${ttsFailed} TTS-nrg cases, ${longSchwa} long-schwa rows, ${badGr} missing /gr/ rows`);
  process.exit(1);
}
console.log(`PASS ${cases.length}/${cases.length} IPA cases; ${ttsCases.length}/${ttsCases.length} TTS ngr cases; ${checked} headwords checked, 0 long schwa, ${badGr} missing /gr/`);
