// Verifies the global IPA rules, including the owner-confirmed open penult a.
// Run: node scripts/test-g2p.mjs
import fs from 'node:fs';
import { ipa } from '../src/g2p.js';
import { ttsRespelling } from '../src/speech.js';

const cases = [
  ['papák', 'paː.ˈpaːk'],
  ['kabúd', 'kaː.ˈbud'],
  ['karát', 'kə.ˈraːt'],
  ['kabúg', 'kə.ˈbuɡ'],
  ['abú', 'ə.ˈbu'],
  ['patakál', 'pə.taː.ˈkaːl'],
  ['animál', 'ə.ni.ˈmaːl'],
  ['carat', 'kə.ˈraːt'],
  ['cabug', 'kə.ˈbuɡ'],
  ['abu', 'ə.ˈbu'],
  ['gangrena', 'ɡaŋ.ˈɡrɛː.nə'],
  ['bába', 'ˈbaː.ba'],
  ['babâ', 'ba.ˈbaːʔ'],
  ['bábâ', 'ˈbaː.ˈbaːʔ'],
  ['ábut', 'ˈaː.but'],
  ['kawáli', 'kə.ˈwaː.li'],
  ['salabadiúc', 'sə.lə.bə.di.ˈuk'],
  ['sangguní', 'saŋ.ɡu.ˈniː'],
  ['lipúru', 'li.ˈpu.ru'],
  ['gangréna', 'ɡaŋ.ˈɡrɛː.nə'],
  ['kongrésu', 'koŋ.ˈɡrɛː.su'],
  ['ingrátu', 'iŋ.ˈɡraː.tu'],
  ['engranáhe', 'ɛŋ.ɡrə.ˈnaː.hi'],
  ['agresívu', 'a.ɡrɛ.ˈsiː.bu'],
  ['prográma', 'pro.ˈɡraː.ma'],
  ['konsagrá', 'kon.saː.ˈɡraː'],
  ['négra', 'ˈnɛː.ɡra'],
  ['Ungría', 'uŋ.ˈɡriː.a'],
  ['maldà', 'mal.ˈdaʔ'],
  ['mitlà', 'mit.ˈlaʔ'],
  ['salà', 'sa.ˈlaʔ'],
  ['salâ', 'sa.ˈlaːʔ'],
  ['tàlanan', 'ˈta.la.nan'],
  ['abàd', 'a.ˈbad'],
  // Owner global rules (2026-12-28): f→p, v→b, z→s, x→ks, ch→ts, ll→l+j,
  // ñ→ny, vowel glides, unmarked a = /a/ everywhere.
  ['fónda', 'ˈpoːn.da'],
  ['visíta', 'bi.ˈsiː.ta'],
  ['zaragáte', 'sa.ra.ˈɡaː.tɛ'],
  ['exámin', 'ɛk.ˈsaː.min'],
  ['oxíhenu', 'ok.ˈsiː.hɛ.nu'],
  ['facháda', 'pa.ˈtsaː.da'],
  ['kaballéru', 'ka.bal.ˈjɛː.ru'],
  ['follétu', 'pol.ˈjɛː.tu'],
  ['llóku', 'ˈljoː.ku'],
  ['sobrepélliz', 'sob.rɛ.ˈpɛːl.jis'],
  ['señora', 'sɛ.ˈnjo.ra'],
  ['España', 'ɛs.ˈpa.nja'],
  ['kampánia', 'kam.ˈpaː.nja'],
  ['pasíliu', 'pa.ˈsiː.lju'],
  ['funsión', 'pun.ˈsjoːn'],
  ['banúa', 'ba.ˈnu.a'],
  ['larawan', 'la.ˈra.wan'],
  // Owner default-stress rule (2026-12-29; default-stress-1 review, all 10
  // approved): unaccented multisyllabic headwords take penultimate stress;
  // Spanish loans ending in a consonant other than -n/-s take final stress.
  ['agas', 'ˈa.ɡas'],
  ['aligapgap', 'a.li.ˈɡap.ɡap'],
  ['alintana', 'a.lin.ˈta.na'],
  ['adobe', 'a.ˈdo.bɛ'],
  ['alkansya', 'al.ˈkans.ja'],
  ['arras', 'ˈar.ras'],
  ['alkohol', 'al.ko.ˈhol'],
  ['abrasador', 'ab.ra.sa.ˈdor'],
  ['karidad', 'ka.ri.ˈdad'],
  ['ilangílang', 'i.la.ˈŋiː.laŋ'],
  // Owner rule 2026-12-29 (Batch 8 tángga): every double-g (gg) headword
  // keeps the g sound isolated from ŋ / the preceding coda.
  ['tángga', 'ˈtaːŋ.ɡa'],
  ['lenggwahe', 'lɛŋ.ˈɡwa.hɛ'],
  ['sanggwák', 'saŋ.ˈɡwaːk'],
  ['tanggwák', 'taŋ.ˈɡwaːk'],
  // Umlaut (2026-12-30): old/Spanish u (güe = gwe), not dropped.
  ['güe', 'ɡwɛ'],
  ['ungüentu', 'un.ˈɡwɛn.tu'],
  ['vergüenza', 'bɛr.ˈɡwɛn.sa'],
  ['küib', 'kwib'],
  // Hyphen syllable boundary (2026-12-30): no doubled coda across the hyphen.
  ['ab-byáng', 'ab.ˈbjaːŋ'],
  ['ak-klis', 'ˈak.klis'],
  ['balík-kwas', 'ba.ˈliːk.kwas'],
  ['kan-nyán', 'kan.ˈnjaːn'],
  // Respelled by owner 2026-12-30 (no hyphen/double letter).
  ['abyáng', 'ab.ˈjaːŋ'],
  ['aklis', 'ˈak.lis'],
  ['kaládwa', 'ka.ˈlaːd.wa'],
  // Owner review 2026-12-30 (13-word audio review): ai diphthong;
  // bagul/bagut/baguc-bagucan gu -> dyu.
  ['báiki', 'ˈbaːj.ki'],
  ['kaibát', 'kaj.ˈbaːt'],
  ['bagúl', 'ba.ˈdjul'],
  ['bagút', 'ba.ˈdjut'],
  ['baguk-bagúkan', 'ba.ˈdjuk.ba.ˈdju.kan'],
  // Owner 2026-12-30: initial ung- sounds oong (long u before ŋ).
  ['ungkát', 'uŋ.ˈkaːt'],
  ['unggák', 'uŋ.ˈɡaːk'],
  ['úngkit', 'ˈuŋ.kit'],
  ['úngsul', 'ˈuŋ.sul'],
];

let failed = 0;
for (const [word, expected] of cases) {
  const got = ipa(word);
  if (got !== expected) {
    failed += 1;
    console.error(`FAIL ${word}: expected /${expected}/, got /${got}/`);
  }
}

// Syllable-aware rollout (v216): K headwords are split into syllables with
// hyphens (G2P-aligned, onset clusters kept), "ngr" still respelled ng-gr for
// a hard /gr/, "-ging" -> "-ghing" for hard g, and word-final "-ngu" -> "-ngú"
// so Google fil says the syllable instead of spelling N G U.
const ttsCases = [
  ['kongrésu', 'kong-gré-su'],
  ['ingrátu', 'ing-grá-tu'],
  ['engranáhe', 'eng-gra-ná-he'],
  ['Ungría', 'ung-grí-a'],
  ['agresívu', 'ah-gre-sí-bu'],
  ['prográma', 'pro-grá-ma'],
  ['danúm', 'da-num'],
  ['alangán', 'ah-la-ngán'],
  ['alipís', 'ah-li-pís'],
  ['kasundwan', 'ka-sun-dwan'],
  ['balintwád', 'ba-lin-twád'],
  ['alíngging', 'ah-líng-ghing'],
  ['alingóngu', 'ah-li-ngó-ngu'],
  ['maldà', 'mal-dà'],
  ['mitlà', 'mit-là'],
  ['birà', 'bi-rà'],
  ['fónda', 'pón-da'],
  ['visíta', 'bi-sí-ta'],
  ['oxíhenu', 'ok-sí-he-nu'],
  ['exámin', 'ek-sá-min'],
  ['achára', 'ah-tsá-ra'],
  ['facháda', 'pa-tsá-da'],
  ['sobrepélliz', 'so-bre-pé-lyis'],
  ['señora', 'se-nyo-ra'],
  ['España', 'es-pa-nya'],
  ['kampánia', 'kam-pá-nya'],
  ['pasíliu', 'pa-sí-lyu'],
  ['funsión', 'pun-syón'],
  ['kaballéru', 'ka-ba-lyé-ru'],
  ['larawan', 'la-ra-wan'],
  // Owner default-stress rule + a/A → ah rule (2026-12-29).
  ['agas', 'ah-gas'],
  ['aligapgap', 'ah-li-gap-gap'],
  ['alintana', 'ah-lin-ta-na'],
  ['adobe', 'ah-do-be'],
  ['alkansya', 'al-kan-sya'],
  ['arras', 'ar-ras'],
  ['alkohol', 'al-ko-hol'],
  ['abrasador', 'ah-bra-sa-dor'],
  ['karidad', 'ka-ri-dad'],
  ['ilangílang', 'i-la-ngí-lang'],
  // Owner rule 2026-12-29: every headword ending in -te sounds "tè".
  ['estánte', 'es-tán-tè'],
  ['kórte', 'kór-tè'],
  // Umlaut (2026-12-30).
  ['ungüentu', 'oon-gwen-tu'],
  ['vergüenza', 'ber-gwen-sa'],
  // Hyphen TTS default stress across the whole word (2026-12-31).
  ['ak-klis', 'ak-klis'],
  ['kun-nyat', 'kun-nyat'],
  ['sad-dya', 'sad-dya'],
  // Prefix trailing hyphen dropped for TTS.
  ['mang-', 'mang'],
  ['palpi-', 'pal-pi'],
  // Junk punctuation stripped for TTS.
  ['de.^', 'de'],
  ['pungsú¿', 'pung-su'],
  // ai diphthong (baiki "ba ay ki") + initial u -> oo (uran/úray).
  ['báiki', 'báy-ki'],
  ['kaibát', 'kay-bát'],
  ['urán', 'u-rán'],
  ['úray', 'u-ray'],
  ['gutúl', 'gu-tul'],
  ['upung', 'u-pung'],
  ['úki', 'u-ki'],
  ['úngkit', 'ung-kit'],
  ['búngsul', 'bung-sul'],
  ['úngul', 'u-ngul'],
  ['úpung', 'u-pung'],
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
