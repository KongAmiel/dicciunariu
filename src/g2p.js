/**
 * A small rule-based pronunciation sketch for Kapampangan.
 *
 * It reads the diacritics the dictionary prints:
 *   á é í ó ú  stressed (long) vowel
 *   â ê î ô û  vowel with a glottal stop
 *   à è ì ò ù  stressed short vowel (no length mark); word-final grave
 *              also carries a glottal stop (maldà /mal.ˈdaʔ/, mitlà /mit.ˈlaʔ/)
 *   unmarked   short vowel (no length mark), except open penult a before a
 *              final acute vowel is long /aː/ (papák, kabúd)
 *   ñ          palatal nasal /nj/ (owner global rule, 2026-12-28)
 *   f v z x    f→p, v→b, z→s, x→ks; ch→ts; ll→l+j (owner global rules)
 *   gr         hard /gr/ onset cluster kept together (in ngr, the g belongs
 *              to gr, not to the ng digraph: kongrésu /koŋ.ˈɡrɛː.su/)
 * and writes a syllable-divided IPA string.
 *
 * This is a sketch, not an authoritative phonology. Vowel quality and some
 * clusters need the owner's check.
 *
 * Usage: node scripts/g2p.mjs [word ...]
 */
const VOWELS = 'aeiou';
const ACCENTED = {
  á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u',
  à: 'a', è: 'e', ì: 'i', ò: 'o', ù: 'u',
  â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u',
  // Umlaut (2026-12-30): old/Spanish spelling of u (güe = gwe, ungüento,
  // vergüenza). Previously these letters were silently dropped from the IPA.
  ü: 'u', ö: 'u',
};
const VOWEL_IPA = { a: 'a', e: 'ɛ', i: 'i', o: 'o', u: 'u' };
const CONS_IPA = {
  p: 'p', b: 'b', t: 't', d: 'd', k: 'k', g: 'ɡ', s: 's', m: 'm', n: 'n',
  l: 'l', r: 'r', w: 'w', y: 'j', h: 'h', j: 'h',
};

// Owner-confirmed sound-matched IPA for the words whose audio/pronunciation was
// reviewed with the owner. These supersede the automatic rules (e.g. the short
// first syllable of karát /kə.ˈraːt/, kabúg /kə.ˈbuːɡ/, abú /ə.ˈbuː/ from the
// chosen clips, the hard /gr/ of gangréna, and the final /hi/ of engranáhe
// from the chosen "enggranahi" clip). Include K and printed spellings where
// the spelling differs. bába/babâ stay on the automatic rules.
const WORD_IPA = {
  'bábâ': 'ˈbaː.ˈbaːʔ',
  'sumpúng': 'sum.ˈpuŋ',
  sumpung: 'sum.ˈpuŋ',
  'karát': 'kə.ˈraːt',
  karat: 'kə.ˈraːt',
  carat: 'kə.ˈraːt',
  'kabúg': 'kə.ˈbuɡ',
  kabug: 'kə.ˈbuɡ',
  cabug: 'kə.ˈbuɡ',
  'salabadiúc': 'sə.lə.bə.di.ˈuk',
  salabadiuc: 'sə.lə.bə.di.ˈuk',
  'lipúru': 'li.ˈpu.ru',
  lipuro: 'li.ˈpu.ru',
  'kawáli': 'kə.ˈwaː.li',
  kawali: 'kə.ˈwaː.li',
  cauali: 'kə.ˈwaː.li',
  'abú': 'ə.ˈbu',
  abu: 'ə.ˈbu',
  'ábut': 'ˈaː.but',
  abut: 'ˈaː.but',
  'papák': 'paː.ˈpaːk',
  papak: 'paː.ˈpaːk',
  papac: 'paː.ˈpaːk',
  'gangréna': 'ɡaŋ.ˈɡrɛː.nə',
  gangrena: 'ɡaŋ.ˈɡrɛː.nə',
  'engranáhe': 'ɛŋ.ɡrə.ˈnaː.hi',
  engranahe: 'ɛŋ.ɡrə.ˈnaː.hi',
  'animál': 'ə.ni.ˈmaːl',
  animal: 'ə.ni.ˈmaːl',
  'patakál': 'pə.taː.ˈkaːl',
  patacal: 'pə.taː.ˈkaːl',
  'maldà': 'mal.ˈdaʔ',
  malda: 'mal.ˈdaʔ',
  'mitlà': 'mit.ˈlaʔ',
  mitla: 'mit.ˈlaʔ',
  'achára': 'ə.ˈtsaː.ra',
  achara: 'ə.ˈtsaː.ra',
  // Owner review 2026-12-30 (audio-review-queue (1) CSV): bagul/bagut/
  // baguc-bagucan — "gu" sounds dyu (dju).
  'bagúl': 'ba.ˈdjul',
  bagul: 'ba.ˈdjul',
  'bagút': 'ba.ˈdjut',
  bagut: 'ba.ˈdjut',
  'baguk-bagúkan': 'ba.ˈdjuk.ba.ˈdju.kan',
  'baguc-bagucan': 'ba.ˈdjuk.ba.ˈdju.kan',
  // Owner 2026-12-30: gulyak — headword stays gulyak; sound "gul-yak".
  'guliac': 'ˈɡul.jak',
  gulyak: 'ˈɡul.jak',
  // Owner 2026-12-30: ungul — say ung-ul (ng coda, short u): /ˈuŋ.ul/.
  ungul: 'ˈuŋ.ul',
  'úngul': 'ˈuŋ.ul',
  // Owner 2026-12-30: upa — short u (stress only, no length): /ˈu.pa/.
  upa: 'ˈu.pa',
  'úpa': 'ˈu.pa',
  // Owner 2026-12-30: uran — short u (stress on ran): /u.ˈran/.
  uran: 'u.ˈran',
  'urán': 'u.ˈran',
  // Owner 2026-12-30: guyud — per spelling (short u): /ˈɡu.jud/.
  guyud: 'ˈɡu.jud',
  'gúyud': 'ˈɡu.jud',
  // Owner 2026-12-30: gut-family — stress is short (underline stress in
  // the printed book is not vowel length): gutút /ɡu.ˈtut/, gutúl /
  // ɡu.ˈtul/, gutús /ɡu.ˈtus/.
  gutut: 'ɡu.ˈtut',
  gutút: 'ɡu.ˈtut',
  gutul: 'ɡu.ˈtul',
  gutúl: 'ɡu.ˈtul',
  gutus: 'ɡu.ˈtus',
  gutús: 'ɡu.ˈtus',
};


// Owner default-stress rule (2026-12-29, confirmed by the default-stress-1
// review: all 10 sample words approved): unaccented multisyllabic headwords
// get penultimate stress; Spanish loans ending in a vowel, -n or -s also take
// penultimate stress, while Spanish loans ending in another consonant take
// final stress (alkohol, abrasador, karidad). Only the loan words ending in
// another consonant need to be listed; every other unaccented multisyllabic
// word takes the penultimate default. Accented headwords keep their printed
// stress.
const LOAN_FINAL_STRESS = new Set([
  'abraham', 'abrasador', 'adorador', 'alkohol', 'baril', 'buskaraidul',
  'emperador', 'emperatriz', 'espiritwal', 'esteril', 'fantasyador',
  'ferrokaril', 'hentil', 'humedad', 'jwan', 'tamad', 'karidad',
  'konfidensyal', 'liblib', 'mandador', 'marfil', 'metod', 'ministil',
  'nupsyal', 'senial', 'señor', 'traidul', 'trinidad',
]);

export function isLoanFinalStressWord(word) {
  return LOAN_FINAL_STRESS.has(String(word || '').normalize('NFC').toLowerCase().trim());
}

// True when a Spanish loan's ending takes penultimate stress (vowel, -n, -s);
// otherwise a loan takes final stress (owner default-stress rule).
export function hasPenultLoanEnding(word) {
  const letters = String(word || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
  return !letters || 'aeiouns'.includes(letters[letters.length - 1]);
}

// Owner rule (2026-12-28): for multi-headword entries (comma/slash/semicolon/
// parentheses variants, e.g. "ábe, abay", "anák, (sing.)"), the automatic
// pronunciation uses the primary (first) headword only.
export function primaryHeadword(text) {
  return String(text || '')
    .split(/[(\[,;/|]/)[0]
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s,;:.!?*_\]]+$/g, '');
}

const baseVowel = (ch) => (VOWELS.includes(ch) ? ch : ACCENTED[ch] || null);
const acute = (ch) => 'áéíóú'.includes(ch);
const grave = (ch) => 'àèìòù'.includes(ch);
const glottal = (ch) => 'âêîôû'.includes(ch);

function phonemes(word) {
  const w = String(word).toLowerCase();
  const out = [];
  const pushCons = (ipa) => out.push({ type: 'cons', ipa });
  for (let i = 0; i < w.length; i += 1) {
    const ch = w[i];
    const next = w[i + 1] || '';
    // Hyphen is a syllable boundary (2026-12-30): never merge the consonants
    // on both sides (ab-byáng -> /ab.ˈbjaːŋ/, not /abb.ˈjaːŋ/). Push a
    // boundary marker that syllabify treats as a coda/onset cut.
    if (ch === '-') {
      if (out.length) out.push({ type: 'boundary' });
      continue;
    }
    // Owner diphthong rule (2026-12-30, baiki review "ba ay ki"): after a
    // vowel, a following unaccented i/u (with no vowel after it) is a
    // diphthong off-glide, not a separate syllable: baiki -> /ˈbaːj.ki/,
    // kaibát -> /kaj.ˈbaːt/, laing -> /ˈlajŋ/. (Stressed í/ú stay vowels:
    // aíre /a.ˈiː.rɛ/.)
    const prevOut = out[out.length - 1];
    if (
      (ch === 'i' || ch === 'u') && !acute(ch) && !grave(ch) && !glottal(ch) &&
      next && !baseVowel(next) && prevOut && prevOut.type === 'vowel' && !prevOut.glottal
    ) {
      const last = out[out.length - 1];
      if (last && last.type === 'vowel') {
        out.push({ type: 'cons', ipa: ch === 'i' ? 'j' : 'w' });
        continue;
      }
    }
    // Owner global glide rule (2026-12-28): unstressed i/u before another
    // vowel becomes y/w and joins the preceding consonant (ia→ya, iu→yu,
    // ua→wa). A stressed i/u keeps its vowel letter and diacritic (banúa).
    if ((ch === 'i' || ch === 'u' || ch === 'ü' || ch === 'ö') && next && baseVowel(next)) {
      const glide = ch === 'i' ? 'j' : 'w';
      const last = out[out.length - 1];
      if (last && last.type === 'cons' && !/[jw]$/.test(last.ipa)) out[out.length - 1] = { type: 'cons', ipa: last.ipa + glide };
      else pushCons(glide);
      continue;
    }
    const vowel = baseVowel(ch);
    if (vowel) {
      const finalGrave = grave(ch) && i === w.length - 1;
      out.push({
        type: 'vowel',
        ipa: VOWEL_IPA[vowel],
        stress: acute(ch) || glottal(ch) || grave(ch),
        glottal: glottal(ch) || finalGrave,
        long: acute(ch) || glottal(ch),
        acute: acute(ch),
      });
    } else if (ch === 'n' && next === 'g') {
      // Spanish güe (ungüento): the g is a hard /g/ + w, not the ng digraph
      // /ŋ/ — keep n and let the g+ü glide rule below handle gü.
      if (w[i + 2] === 'ü') {
        pushCons('n');
      } else {
        pushCons('ŋ');
        // In "ngr" (kongrésu, gangréna...) the g belongs to the following /gr/
        // onset, not to the "ng" digraph; leave it for the /gr/ rule below.
        if (w[i + 2] !== 'r') i += 1;
      }
    } else if (ch === 'g' && next === 'r') {
      // Keep /gr/ together as one onset unit so syllabify never splits it into
      // a coda /g/ + onset /r/ (agresívu, prográma, konsagrá, négra...).
      pushCons('ɡr');
      i += 1;
    } else if (
      ch === 'g' &&
      next === 'w' &&
      (w[i - 1] === 'g' || (w[i - 1] === '-' && w[i - 2] === 'g'))
    ) {
      // Owner rule (2026-12-29, Batch 8 tángga review): all headwords with
      // double g (gg) keep the g sound isolated from ŋ / the preceding coda
      // (lenggwahe → lɛŋ.ˈɡwa.hɛ, sanggwák → saŋ.ˈɡwaːk, big-gwás →
      // biɡ.ˈɡwaːs; tángga already /ˈtaːŋ.ɡə/).
      pushCons('ɡw');
      i += 1;
    } else if (ch === 'l' && next === 'l') {
      // Owner global ll rule: l + y (kaballéru → ka-bal-yé-ru, pallat → pal-yat).
      pushCons('l');
      pushCons('j');
      i += 1;
    } else if (ch === 'ñ') {
      // Owner global ñ rule: palatal nasal ny (señora, España).
      pushCons('nj');
    } else if (ch === 'c' && next === 'h') {
      // Owner global ch rule: ts (achára → a-tsá-ra, facháda → pa-tsá-da).
      pushCons('ts');
      i += 1;
    } else if (ch === 'f') {
      pushCons('p'); // owner: native speakers say p for f
    } else if (ch === 'v') {
      pushCons('b'); // owner: v is said as b
    } else if (ch === 'z') {
      pushCons('s');
    } else if (ch === 'x') {
      pushCons('k');
      pushCons('s');
    } else if (ch === 'c') {
      const nv = baseVowel(next);
      pushCons(nv && 'ei'.includes(nv) ? 's' : 'k');
    } else if (ch === 'q') {
      // Qu/Qui spelling kept (owner rule 2026-12-28): Spanish qu before e/i
      // is /k/ with silent u (Aquino, Quijote, Paniqui); elsewhere the u is
      // pronounced (Quran /ku.ran/, Quo vadis /kwo.../).
      pushCons('k');
      if (next === 'u' && w[i + 2] && 'eiéí'.includes(w[i + 2])) i += 1;
    } else if (CONS_IPA[ch]) {
      pushCons(CONS_IPA[ch]);
    }
  }
  return out;
}

// A syllable is an onset, one vowel and an optional coda. In a VCCV run the
// last consonant goes with the next syllable.
function syllabify(list) {
  // Split the phoneme list into chunks separated by hyphen boundary markers.
  // Each chunk is syllabified independently, so consonants on both sides of
  // the hyphen never merge into one coda (ab-byáng -> ab.ˈbjaːŋ, ak-klis ->
  // ˈak.lis).
  const chunks = [[]];
  for (const item of list) {
    if (item.type === 'boundary') {
      if (chunks[chunks.length - 1].length) chunks.push([]);
      continue;
    }
    chunks[chunks.length - 1].push(item);
  }
  const syllables = [];
  for (const chunk of chunks) {
    if (!chunk.length) continue;
    let current = [];
    for (let i = 0; i < chunk.length; i += 1) {
      const item = chunk[i];
      if (item.type !== 'vowel') {
        current.push(item);
        continue;
      }
      current.push(item);
      const cluster = [];
      let j = i + 1;
      while (j < chunk.length && chunk[j].type === 'cons') {
        cluster.push(chunk[j]);
        j += 1;
      }
      if (j < chunk.length) {
        current.push(...cluster.slice(0, Math.max(0, cluster.length - 1)));
        syllables.push(current);
        current = cluster.length ? [cluster[cluster.length - 1]] : [];
      } else {
        current.push(...cluster);
        syllables.push(current);
        current = [];
      }
      i = j - 1;
    }
    if (current.length) syllables.push(current);
  }
  return syllables;
}

export function ipa(word, opts = {}) {
  const clean = primaryHeadword(word);
  const fixed = WORD_IPA[clean.normalize('NFC').toLowerCase()];
  if (fixed) return fixed;
  const syllables = syllabify(phonemes(clean));
  // Owner global rules (2026-12-28): an unmarked open-syllable a is /a/
  // everywhere (final and inside the word, e.g. la-ra-wan, sóbra); an open
  // penultimate a before a final acute vowel is long /aː/ (papák, kabúd).
  const last = syllables[syllables.length - 1] || [];
  const finalAcute = last.some((p) => p.type === 'vowel' && p.acute);
  // Owner 2026-12-30: "ung" sounds "oong" in every headword (upung →
  // oo-poong, ungkát /uːŋ.ˈkaːt/, úngkit /ˈuːŋ.kit/, búngsul /ˈbuːŋ.sul/):
  // the u immediately before ŋ is long (not any u in a syllable that also
  // contains ŋ, e.g. úngul /ˈuː.ŋul/). (ungüento Spanish un-gwe excluded.)
  const ungLong = /ung(?![ü])/i.test(clean);
  // Owner default-stress rule (2026-12-29): unaccented multisyllabic headwords
  // take penultimate stress, except Spanish loans ending in a consonant other
  // than -n/-s, which take final stress. Stress-only mark (no ː added).
  const anyStress = syllables.some((syllable) => syllable.some((p) => p.type === 'vowel' && p.stress));
  const loan = typeof opts.loan === 'boolean' ? opts.loan : isLoanFinalStressWord(clean);
  let defaultStressIndex = -1;
  if (!anyStress && syllables.length > 1) {
    defaultStressIndex = loan && !hasPenultLoanEnding(clean) ? syllables.length - 1 : syllables.length - 2;
  }
  return syllables
    .map((syllable, index) => {
      const isStressed = syllable.some((p) => p.stress) || index === defaultStressIndex;
      // u immediately followed by the ŋ coda only (úŋ), not ŋ+u (ŋul).
      const forceLong = ungLong && syllable.some((p, pi) => p.type === 'vowel' && p.ipa === 'u' && syllable[pi + 1] && syllable[pi + 1].type === 'cons' && syllable[pi + 1].ipa === 'ŋ');
      const hasGlottal = syllable.some((p) => p.glottal);
      const vowelIndex = syllable.findIndex((p) => p.type === 'vowel');
      const hasCoda = syllable.slice(vowelIndex + 1).some((p) => p.type === 'cons');
      const isPenult = syllables.length > 1 && index === syllables.length - 2;
      const text = syllable
        .map((p) => {
          if (p.type !== 'vowel') return p.ipa;
          if (p.ipa === 'a' && !p.stress && !p.glottal && !hasCoda) {
            return isPenult && finalAcute ? 'aː' : 'a';
          }
          // Closed-syllable a stays short /a/ (sangguní); acute/circumflex
          // vowels are long/stressed, grave vowels are stressed but short.
          // Owner 2026-12-30: short u lahat — u never takes the length mark.
          if (p.ipa === 'u') return 'u';
          return p.ipa + ((p.long || forceLong) ? 'ː' : '');
        })
        .join('');
      return (isStressed ? 'ˈ' : '') + text + (hasGlottal ? 'ʔ' : '');
    })
    .join('.');
}
