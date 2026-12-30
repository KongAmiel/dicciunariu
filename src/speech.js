// Browser speech for the dictionary: prefer the device TTS voice; if no voice
// starts, synthesize an audible approximation from the IPA string with Web Audio.
import { hasPenultLoanEnding, isLoanFinalStressWord } from './g2p.js';

const VOWEL_FORMANTS = {
  a: [750, 1200], ə: [500, 1500], ɛ: [550, 1800], e: [500, 1850], i: [300, 2300],
  o: [480, 900], ɔ: [550, 850], u: [340, 780],
};

// Owner-confirmed respellings for TTS voices that misread a Kapampangan word.
// Some words use owner-approved hosted clips (see RECORDED_AUDIO); these are
// the online fallbacks and the active TTS values for the rest.
const SPEAK_OVERRIDES = {
  // Accent-specific fallback if the hosted glottal clip cannot play. Raw Google
  // fil "bábà" has the B closest to a proper b (owner check); the hosted clip
  // adds the strong final glottal stop on top of that base.
  'bábâ': { text: 'bábà', lang: 'fil' },
  // Sumpúng fallback: owner picked raw Google fil "soompong" as the best
  // representation (soo first vowel, stable rounded final, clear p closure;
  // no English "sum", no "puang" glide). The hosted clip is the same raw value
  // played at 1.0x.
  'sumpúng': { text: 'soompong', lang: 'fil' },
  // Karát fallback: owner picked raw Google fil "ka-raat" as the best sample
  // after comparing with the Media Dictionary/karat.mp3 reference (two
  // syllables, formants closest to the reference). The hosted clip plays the
  // same raw value at 1.0x.
  karat: { text: 'ka-rat', lang: 'fil' },
  // Animál: owner approved the girl-voice imitation "ah-ni-màl" (nearest to
  // the owner recorded reference; review 2026-12-29). Hosted clip is that raw
  // Google fil value played at 1.0x.
  animal: { text: 'ah-ni-màl', lang: 'fil' },
  // Kabúg fallback: owner picked raw Google fil "kabug?" after comparing with
  // the Media Dictionary/kabug.mp3 reference (shorter raw sample; question
  // intonation lifts the late pitch slightly). Hosted clip plays the same raw
  // value at 1.0x.
  kabug: { text: 'kabug?', lang: 'fil' },
  // Salabadiúc fallback: owner picked raw Google fil "salabadyúc" as the
  // baseline after comparing with Media Dictionary/salabadiuc.mp3 (formants
  // closest in raw set, duration 0.80s near reference 0.78s). Hosted clip
  // plays the same raw value at 1.0x.
  salabadiuc: { text: 'salabadyúc', lang: 'fil' },
  // Lipúru fallback: owner picked "leepúru refmatch tempo 1.12" from the
  // lee-pú-ru samples (li = "lee", stress on pú; pitch ratio 1.30 like the
  // Media Dictionary/lipuru.mp3 reference). Hosted clip plays it at 1.0x.
  lipuru: { text: 'leepúru', lang: 'fil' },
  // Kawáli fallback: owner picked raw Google fil "kawali" (no acute) after
  // comparing with the Media Dictionary/kawali.mp3 reference — 0.74s, natural
  // raw sample. Hosted clip plays the same raw value at 1.0x.
  kawali: { text: 'kawali', lang: 'fil' },
  // Abú fallback: owner picked raw Google fil "ah-bú" after comparing with
  // the Media Dictionary/abu.mp3 reference — formants closest, best raw DTW.
  // Hosted clip plays the same raw value at 1.0x.
  'abú': { text: 'ah-bú', lang: 'fil' },
  // Ábut fallback: owner picked raw Google fil "uhhh-boot" (long uh + boot)
  // after comparing with the Media Dictionary/abut.mp3 reference — formants
  // close. Hosted clip plays the same raw value at 1.0x.
  'ábut': { text: 'uhhh-boot', lang: 'fil' },
  // Papák fallback: owner picked raw Google fil "pa-paak" from the papák
  // candidates (plain hyphen). Hosted clip plays the same raw value at 1.0x.
  'papák': { text: 'pa-paak', lang: 'fil' },
  // Gangréna fallback: owner picked Raw ganggrenah from the strong-gre round
  // (compact, no hyphen/accent, hard /gr/ in the stressed syllable). Hosted
  // clip plays the same raw Google fil value at 1.0x.
  gangrena: { text: 'ganggrenah', lang: 'fil' },
  // Engranáhe fallback: owner picked the nearest raw Google fil clip
  // "enggranahi" (compact double g for hard /gr/, final "hi") against
  // Media Dictionary/engranahi.mp3. Hosted clip plays the same raw value at
  // 1.0x; the register-matched alternatives were not selected.
  engranahe: { text: 'enggranahi', lang: 'fil' },
  // Owner-approved B-word review clips (2026-12-25 admin audio review / local
  // candidate pages). Hosted clips play the exact chosen candidate files.
  bira: { text: 'biraá', lang: 'fil' },
  binulu: { text: 'binúlu', lang: 'fil' },
  biu: { text: 'biyu', lang: 'fil' },
  bingut: { text: 'bi-ngut', lang: 'fil' },
  'batic-cuas': { text: 'batik-kuas', lang: 'fil' },
  baticola: { text: 'ba-ti-ko-la', lang: 'fil' },
  baticobre: { text: 'batikób-re', lang: 'fil' },
  batea: { text: 'bat-yaâ', lang: 'fil' },
  'bal-lyan': { text: 'balyán', lang: 'fil' },
  'balyan': { text: 'balyán', lang: 'fil' },
  batibut: { text: 'ba-tí-boot', lang: 'fil' },
  binangal: { text: 'bi-naá-ngal', lang: 'fil' },
  buklat: { text: 'booklat', lang: 'fil' },
  biray: { text: 'bíráy', lang: 'fil' },
  // Owner-approved random-10 syllable-aware review clips (2026-12-25).
  tutug: { text: 'tú-túg', lang: 'fil' },
  pabusta: { text: 'pa-bus-ta', lang: 'fil' },
  yukub: { text: 'yukúb', lang: 'fil' },
  alangan: { text: 'uh-la-ngán', lang: 'fil' },
  saldak: { text: 'sal-dak', lang: 'fil' },
  kalawat: { text: 'kaláwat', lang: 'fil' },
  musal: { text: 'mu-sál', lang: 'fil' },
  gamgam: { text: 'gam-gáám', lang: 'fil' },
  damak: { text: 'dámak', lang: 'fil' },
  lumbe: { text: 'loom-bé', lang: 'fil' },
  // Representative 10 batch 2 approved clips (2026-12-25).
  bakuku: { text: 'ba-ku-ku', lang: 'fil' },
  bangle: { text: 'bang-le', lang: 'fil' },
  babayi: { text: 'babáyi', lang: 'fil' },
  balawis: { text: 'baláwis', lang: 'fil' },
  granolitik: { text: 'gra-no-li-tik', lang: 'fil' },
  alimpungatan: { text: 'alimpungatan', lang: 'fil' },
  balisusu: { text: 'balisusu', lang: 'fil' },
  aklat: { text: 'ak-lat', lang: 'fil' },
  ungria: { text: 'ong-gri-ya', lang: 'fil' },
  alata: { text: 'uh-là-ta', lang: 'fil' },
  // Representative 10 batch 3 approved clips (2026-12-25).
  bwagan: { text: 'bwágan', lang: 'fil' },
  balintwad: { text: 'ba-lin-twád', lang: 'fil' },
  kasundwan: { text: 'ka-sun-dwan', lang: 'fil' },
  klasifika: { text: 'klasífika', lang: 'fil' },
  // Representative 10 batch 3 fixes approved (2026-12-25).
  absi: { text: 'absi', lang: 'fil' },
  asdo: { text: 'as-do', lang: 'fil' },
  alimbwag: { text: 'alim-bwág', lang: 'fil' },
  kapunt: { text: 'ka-pu-rit', lang: 'fil' },
  kundant: { text: 'kun-da-rit', lang: 'fil' },
  dambwala: { text: 'dambuALa', lang: 'fil' },
  birador: { text: 'bi-ra-dór', lang: 'fil' },
  alimbubu: { text: 'alimbubú', lang: 'fil' },
  bugnut: { text: 'boog-noot', lang: 'fil' },
  alimbuang: { text: 'alimbuáng', lang: 'fil' },
  bitasa: { text: 'bi-ta-sa', lang: 'fil' },
  alimbuke: { text: 'alimb-bú-ke', lang: 'fil' },
  birang: { text: 'bi-rang', lang: 'fil' },
  alimbuyu: { text: 'uh-lim-BBú-yu', lang: 'fil' },
  // Production reject alimít approved 2026-12-25: plain Google fil single-i
  // base 'ah li mít' (owner: "good na ito"; no extra i before T). Hosted clip
  // is the same trimmed+levelled single-i base played at 1.0x.
  alimit: { text: 'ah-li-mít', lang: 'fil' },
  // Production rejects batch 2 (2026-12-25): owner approved the plain spelling
  // candidates alipatpat, alinlangan, alinggatung.
  alipatpat: { text: 'alipatpat', lang: 'fil' },
  alinlangan: { text: 'alinlangan', lang: 'fil' },
  alinggatung: { text: 'alinggatung', lang: 'fil' },
  // Production rejects batch 2 round 2 (2026-12-25): owner approved the
  // hard-G alíngging candidate (uh-líng-ghing), the girl-pitch rhythm-matched
  // alimpúyu alternate, and the plain TTS base alimúm.
  alingging: { text: 'uh-líng-ghing', lang: 'fil' },
  alimpuyu: { text: 'ah-lim-pú-yu', lang: 'fil' },
  alimum: { text: 'ah-li-múm', lang: 'fil' },
  // Production rejects batch 2 round 3 (2026-12-25): owner approved the plain
  // TTS bases alingíng ('ah li nging') and alimpuyút ('ah lim pu yut', clear
  // 'lim' vowel).
  alinging: { text: 'ah-li-nging', lang: 'fil' },
  alimpuyut: { text: 'ah-lim-pu-yut', lang: 'fil' },
  // Production rejects batch 2 round 4 (2026-12-25): owner approved pure-i
  // alipís ('ah lee pees') and proper -ngu alingóngu ('ah-li-ngó-ngú' short).
  alipis: { text: 'ah-lee-pees', lang: 'fil' },
  alingongo: { text: 'ah-li-ngó-ngú', lang: 'fil' },
  // maldà / mitlà review approved 2026-12-26: owner picked raw Google fil
  // "mal-dà" and "mit-là" (grave spelling, short stressed final a + glottal).
  malda: { text: 'mal-dà', lang: 'fil' },
  mitla: { text: 'mit-là', lang: 'fil' },
  // Production rejects batch 3 / 3b approved 2026-12-26.
  alipsusu: { text: 'ah-lip-su-sú', lang: 'fil' },
  alistu: { text: 'uhlístu', lang: 'fil' },
  alisuag: { text: 'uhliswág', lang: 'fil' },
  'balis-swag': { text: 'ba-liss-waag', lang: 'fil' },
  balobalo: { text: 'ba-lo-báa-lu', lang: 'fil' },
  baloc: { text: 'báa-lok', lang: 'fil' },
  baltang: { text: 'baltang', lang: 'fil' },
  alipit: { text: 'uhliipit', lang: 'fil' },
  // Production rejects batch 3 fix approved 2026-12-26.
  alipugpug: { text: 'uhlipúgpúg', lang: 'fil' },
  alis: { text: 'aahlis', lang: 'fil' },
  // Production rejects batch 3 fix 2 approved 2026-12-26.
  balisung: { text: 'balísoong', lang: 'fil' },
  balisungsung: { text: 'ba-lis-soong-soong', lang: 'fil' },
  // Production rejects batch 3 fix 3 approved 2026-12-26.
  alipup: { text: 'ahlípoop', lang: 'fil' },
  // Suspicious-IPA batch 1 approved 2026-12-26.
  fonda: { text: 'foon-da', lang: 'fil' },
  visita: { text: 'bisíta', lang: 'fil' },
  oxihenu: { text: 'oksíhenu', lang: 'fil' },
  kaballero: { text: 'ka-bal-yé-ru', lang: 'fil' },
  senora: { text: 'señóra', lang: 'fil' },
  kampania: { text: 'kampánya', lang: 'fil' },
  sobra: { text: 'sóbra', lang: 'fil' },
  larawan: { text: 'la-rá-wan', lang: 'fil' },
  // Suspicious-IPA batch 1 fix 2 approved 2026-12-26.
  achara: { text: 'uh-tsara', lang: 'fil' },
  // Suspicious-IPA batch 1 fix 6 approved 2026-12-26 (hosted custom clip:
  // long ga + abrupt té; TTS fallback uses long-ga spelling zaragáaté).
  zaragate: { text: 'zaragáaté', lang: 'fil' },
  // Suspicious-IPA batch 2 approved 2026-12-26.
  funsion: { text: 'foon-syón', lang: 'fil' },
  zapote: { text: 'sa-pó-tè', lang: 'fil' },
  fachada: { text: 'pa-tsá-da', lang: 'fil' },
  senorita: { text: 'señoríta', lang: 'fil' },
  pasiliu: { text: 'pasílyu', lang: 'fil' },
  kami: { text: 'kami', lang: 'fil' },
  // Suspicious-IPA batch 2 fix approved 2026-12-26.
  examin: { text: 'eksámeen', lang: 'fil' },
  tuliksa: { text: 'too-lík-sa', lang: 'fil' },
  // Suspicious-IPA batch 2 fix 3 approved 2026-12-26 (custom abrupt voloon
  // 0.75x clip; TTS fallback is the owner respelling voloontád).
  voluntad: { text: 'voloontád', lang: 'fil' },
  // Suspicious-IPA batch 2 fix 4 approved 2026-12-26 (custom hard-G long-ri
  // clip; TTS fallback is the owner-selected gheh-ril-ya base).
  gerillia: { text: 'gheh-ril-ya', lang: 'fil' },
  // LL words review 2/2 approved 2026-12-26 (sill headword pending owner edit
  // to silî; hosted clip stays mapped under the original K key sill).
  magallanes: { text: 'ma-gal-yá-nez', lang: 'fil' },
  pallat: { text: 'pal-yat', lang: 'fil' },
  sill: { text: 'sí-li', lang: 'fil' },
  'silî': { text: 'sí-li', lang: 'fil' },
  sobrepelliz: { text: 'sobrepélyiz', lang: 'fil' },
  valle: { text: 'bal-yé', lang: 'fil' },
  // LL review 2/2 fix approved 2026-12-26: headword corrections ilóco (was
  // llóku), pilì (was pill), tilî (was tíll). Original K keys kept as fallback.
  lloku: { text: 'i-ló-co', lang: 'fil' },
  'ilóco': { text: 'i-ló-co', lang: 'fil' },
  pill: { text: 'pí-li', lang: 'fil' },
  'pilì': { text: 'pí-li', lang: 'fil' },
  till: { text: 'ti-lí', lang: 'fil' },
  'tilî': { text: 'ti-lí', lang: 'fil' },
  // Ñ words review 3/3 fix approved 2026-12-26: tañará -> tanarà.
  tanara: { text: 'ta-na-ra', lang: 'fil' },
  'tanarà': { text: 'ta-na-ra', lang: 'fil' },
  // LL words review 1/2 approved 2026-12-26.
  'búlldog, buldúg': { text: 'bul-dog, bul-dúg', lang: 'fil' },
  estrella: { text: 'estrelya', lang: 'fil' },
  // Ñ words review 1/3 approved 2026-12-26.
  banos: { text: 'bá-ños', lang: 'fil' },
  espana: { text: 'es-pá-nya', lang: 'fil' },
  'jalapéño (sp': { text: 'ha-la-pé-nyo', lang: 'fil' },
  jalapeno: { text: 'ha-la-pé-nyo', lang: 'fil' },
  'jwan teñosu': { text: 'hwan te-ño-su', lang: 'fil' },
  jwantenosu: { text: 'hwan te-ño-su', lang: 'fil' },
  // Ñ words review 2/3 approved 2026-12-26.
  malakanan: { text: 'ma-la-kan-yang', lang: 'fil' },
  'malakañan': { text: 'ma-la-kan-yang', lang: 'fil' },
  'niño, niña': { text: 'ni-nyo ni-nya', lang: 'fil' },
  'niño bonitu': { text: 'ni-ño bo-ni-tu', lang: 'fil' },
  'niño, santu': { text: 'ni-ño, san-tu', lang: 'fil' },
  senor: { text: 'señór', lang: 'fil' },
  senoritu: { text: 'se-ño-ri-tu', lang: 'fil' },
  // LL words review 1/2 fix approved 2026-12-26.
  ballgat: { text: 'ba-lí-gat', lang: 'fil' },
  baligat: { text: 'ba-lí-gat', lang: 'fil' },
  'balígat': { text: 'ba-lí-gat', lang: 'fil' },
  kollektor: { text: 'ko-lek-tór', lang: 'fil' },
  kubll: { text: 'kubli', lang: 'fil' },
  kubli: { text: 'kubli', lang: 'fil' },
  'kublì': { text: 'kubli', lang: 'fil' },
  folletu: { text: 'pul-yé-tu', lang: 'fil' },
  // Ñ words review 2/3 fix approved 2026-12-26: préñu -> préno.
  'préñu': { text: 'pre-no', lang: 'fil' },
  prenu: { text: 'pre-no', lang: 'fil' },
  'préno': { text: 'pre-no', lang: 'fil' },
  preno: { text: 'pre-no', lang: 'fil' },
  // Ñ words review 2/3 fix 2 approved 2026-12-26: piñáta -> pinátà.
  pinata: { text: 'pee-nátà', lang: 'fil' },
  'pinátà': { text: 'pee-nátà', lang: 'fil' },
  'piñáta': { text: 'pee-nátà', lang: 'fil' },
  // Ñ words review 1/3 fix approved 2026-12-26.
  'ahénsya de empéños': { text: 'ah-hén-sya de em-pé-ños', lang: 'fil' },
  banaba: { text: 'ba-na-bà', lang: 'fil' },
  'banabà': { text: 'ba-na-bà', lang: 'fil' },
  'bañabá': { text: 'ba-na-bà', lang: 'fil' },
  banas: { text: 'ba-nas', lang: 'fil' },
  'bánas': { text: 'ba-nas', lang: 'fil' },
  'báñas': { text: 'ba-nas', lang: 'fil' },
  'kompañía, kumpania': { text: 'kum-pan-ya', lang: 'fil' },
  laganas: { text: 'la-gá-nas', lang: 'fil' },
  'lagánas': { text: 'la-gá-nas', lang: 'fil' },
  'lagáñas': { text: 'la-gá-nas', lang: 'fil' },
  // Ñ words review 1/3 fix 2 approved 2026-12-26: áñu -> áño.
  'áñu': { text: 'uh-ño', lang: 'fil' },
  'áño': { text: 'uh-ño', lang: 'fil' },
  // LL words review 1/2 fix 3 approved 2026-12-28 (Google girl voice).
  abll: { text: 'ab-lí', lang: 'fil' },
  abli: { text: 'ab-lí', lang: 'fil' },
  'ablì': { text: 'ab-lí', lang: 'fil' },
  gull: { text: 'guh-lí', lang: 'fil' },
  guli: { text: 'guh-lí', lang: 'fil' },
  'gúlî': { text: 'guh-lí', lang: 'fil' },
  // K words girl-voice imitation review approved 2026-12-28 (Google girl voice).
  'kampúl': { text: 'kam pool', lang: 'fil' },
  'kamás': { text: 'ka-maas', lang: 'fil' },
  'kamátsilís': { text: 'kamatsilis', lang: 'fil' },
  'kamatutwánan': { text: 'ka-ma-toot-waa-nan', lang: 'fil' },
  'kamaú': { text: 'ka-má-ú', lang: 'fil' },
  'kambíng': { text: 'kam biing', lang: 'fil' },
  'kámia': { text: 'kámya', lang: 'fil' },
  'kamiás': { text: 'ka-myaas', lang: 'fil' },
  'kaministílan': { text: 'kaministílan', lang: 'fil' },
  'kamuníng': { text: 'kamuning', lang: 'fil' },
  'kamúting dútung': { text: 'ka moo ting doo toong', lang: 'fil' },
  'kánâ': { text: 'ka-na', lang: 'fil' },
  'kána': { text: 'ka-na', lang: 'fil' },
  'kanán': { text: 'kanan', lang: 'fil' },
  'kanaúl': { text: 'ka na úl', lang: 'fil' },
  'kandulî': { text: 'kanduli', lang: 'fil' },
  'kandúng': { text: 'kan doong', lang: 'fil' },
  'kandút': { text: 'kan doot', lang: 'fil' },
  'kangkáng': { text: 'kang-kang', lang: 'fil' },
  'kangkúng': { text: 'kang-kung', lang: 'fil' },
  'kánghe': { text: 'káng-hé', lang: 'fil' },
  'kaníni': { text: 'ka-nii-ni', lang: 'fil' },
  'kanínu': { text: 'ka-nee-nu', lang: 'fil' },
  'kaníta': { text: 'ka ní ta', lang: 'fil' },
  'kaníti': { text: 'ka-nee-ti', lang: 'fil' },
  'kanlalámat': { text: 'kan-la-la-mat', lang: 'fil' },
  'kanláng': { text: 'kanláng', lang: 'fil' },
  'kanlúng': { text: 'kanloong', lang: 'fil' },
  'kansúng': { text: 'kan soong', lang: 'fil' },
  'kan-nyán': { text: 'kán-nyán', lang: 'fil' },
  'kanyán': { text: 'kán-nyán', lang: 'fil' },
  'kantília': { text: 'kan-tí-lyá', lang: 'fil' },
  'kanô': { text: 'kano', lang: 'fil' },
  'kanú': { text: 'kano', lang: 'fil' },
  'kanwán': { text: 'kan-waan', lang: 'fil' },
  'kanwánan': { text: 'ka-nwaa-nan', lang: 'fil' },
  'kùnuárî': { text: 'kunwari', lang: 'fil' },
  'kanwári': { text: 'kunwari', lang: 'fil' },
  'kanúgtug': { text: 'kanugtug', lang: 'fil' },
  'kapakanán': { text: 'kapakanan', lang: 'fil' },
  'kápad': { text: 'kápad', lang: 'fil' },
  'kapahamákan': { text: 'kapahamakan', lang: 'fil' },
  'kapampángan': { text: 'kapampangan', lang: 'fil' },
  'kapampangan': { text: 'kapampangan', lang: 'fil' },
  'kapâ mù': { text: 'kapa mu', lang: 'fil' },
  'kapámu': { text: 'kapa mu', lang: 'fil' },
  'kapápakanán': { text: 'ka pá pa ka nán', lang: 'fil' },
  'kápat': { text: 'kaa-paht', lang: 'fil' },
  'kapiliniá': { text: 'kapilinyaa', lang: 'fil' },
  'kapís': { text: 'ka-pees', lang: 'fil' },
  'kapisánan': { text: 'kapisanan', lang: 'fil' },
  'kapupút': { text: 'ka-pu-put', lang: 'fil' },
  'karampátan': { text: 'karampatan', lang: 'fil' },
  'kárang': { text: 'kárang', lang: 'fil' },
  'karaníwan': { text: 'karaniwan', lang: 'fil' },
  'karás': { text: 'ka-rá-s', lang: 'fil' },
  'karát': { text: 'ka-rat', lang: 'fil' },
  'karéla': { text: 'karéla', lang: 'fil' },
  'karí': { text: 'ka-ri', lang: 'fil' },
  'káringgan.': { text: 'káringgan', lang: 'fil' },
  'kartília, gartília': { text: 'kartilya, gartilya', lang: 'fil' },
  'kárug': { text: 'ká-rúg', lang: 'fil' },
  'kasà': { text: 'ka-sá', lang: 'fil' },
  'kasá': { text: 'ka-sá', lang: 'fil' },
  'kampanília': { text: 'kampanílya', lang: 'fil' },
  'kampapalis.': { text: 'kam pa pa lis', lang: 'fil' },
  'kampî': { text: 'kampi', lang: 'fil' },
  // K girl-voice fix 1 approved 2026-12-28 (Google girl voice).
  'kampúng': { text: 'kam-poohng', lang: 'fil' },
  'cappuccino': { text: 'ka-pu-tsi-nu', lang: 'fil' },
  'kappuksínu': { text: 'ka-pu-tsi-nu', lang: 'fil' },
  'karrot': { text: 'kár-rot', lang: 'fil' },
  'kapáya': { text: 'ka-pá-yaa', lang: 'fil' },
  // K girl-voice fix 2 approved 2026-12-28 (Google girl voice).
  'kapkáp': { text: 'kup kaap', lang: 'fil' },
  // K girl-voice fix 5 approved 2026-12-28 (headword changed kaniás → kanlas).
  'kanlas': { text: 'kan-laas', lang: 'fil' },
  // Multi-headword sample review approved 2026-12-28: Viva! (Sp.) intrj.
  'viva! (sp.) intrj': { text: 'bi-ba', lang: 'fil' },
  'viva': { text: 'bi-ba', lang: 'fil' },
  // Multi-headword fix 1 approved 2026-12-28.
  'abúso, abusu': { text: 'ah bús sooo', lang: 'fil' },
  'abuso, abusu': { text: 'ah bús sooo', lang: 'fil' },
  'ákta, áktas': { text: 'ák-ta, ák-tas', lang: 'fil' },
  'acta, actas': { text: 'ák-ta, ák-tas', lang: 'fil' },
  'anónima, anónimo': { text: 'ah nó ni ma', lang: 'fil' },
  'anónima, anónimu': { text: 'ah nó ni ma', lang: 'fil' },
  'agwináldo, emilio famy': { text: 'ahgui naldu', lang: 'fil' },
  'memak/pak': { text: 'me-mak', lang: 'fil' },
  'memak/pac': { text: 'me-mak', lang: 'fil' },
  'metod/sta': { text: 'metodista', lang: 'fil' },
  // Multi-headword fix 2 approved 2026-12-28.
  'akwá, ikwá': { text: 'ak-wa, ik-wa', lang: 'fil' },
  'acua, icua': { text: 'ak-wa, ik-wa', lang: 'fil' },
  'wális (sp.) var': { text: 'waa-lis', lang: 'fil' },
  'ohales (sp.) var': { text: 'waa-lis', lang: 'fil' },
  'wális': { text: 'waa-lis', lang: 'fil' },
  // Multi-headword fix 3 approved 2026-12-28: ábe, abay.
  'ábe, abay': { text: 'aah behh', lang: 'fil' },
  'abe, abay': { text: 'aah behh', lang: 'fil' },
  // Default-stress sample review approved 2026-12-29 (all 10 words; owner
  // comments/notes followed through permanently: default stress + a/A → ah).
  'alkansya': { text: 'al-kán-sya', lang: 'fil' },
  'alcancia': { text: 'al-kán-sya', lang: 'fil' },
  'alkohol': { text: 'al-ko-hól', lang: 'fil' },
  'alcohol': { text: 'al-ko-hól', lang: 'fil' },
  'agas': { text: 'ah-gas', lang: 'fil' },
  'ilangílang': { text: 'i-la-ngi-lang', lang: 'fil' },
  'ilangilang': { text: 'i-la-ngi-lang', lang: 'fil' },
  'alangilang': { text: 'i-la-ngi-lang', lang: 'fil' },
  'aligapgap': { text: 'ah-li-gap-gáp', lang: 'fil' },
  'alintana': { text: 'ah-lin-ta-na', lang: 'fil' },
  'adobe': { text: 'ah-dó-bè', lang: 'fil' },
  'arras': { text: 'ar-ras', lang: 'fil' },
  'abrasador': { text: 'uh-bra-sa-dór', lang: 'fil' },
  'karidad': { text: 'ka-ri-dád', lang: 'fil' },
  'caridad': { text: 'ka-ri-dád', lang: 'fil' },
  // J sound sample review approved 2026-12-29 (10 words; no global j→h rule:
  // owner chose word-specific respellings).
  'jueteng': { text: 'hwé-teng', lang: 'fil' },
  'juegu': { text: 'hwé-gu', lang: 'fil' },
  'judaismu': { text: 'joo-da-is-mu', lang: 'fil' },
  'jurisdiksion': { text: 'jurisdiksión', lang: 'fil' },
  'jussoli': { text: 'jus soli', lang: 'fil' },
  'jesus': { text: 'hesus', lang: 'fil' },
  'jonas': { text: 'djó-nas', lang: 'fil' },
  'adjetivu': { text: 'adjetivo', lang: 'fil' },
  'marijwana': { text: 'ma-ri-wa-na', lang: 'fil' },
  'jinjin': { text: 'jin-jin', lang: 'fil' },
  // J sound sample batch 2 approved 2026-12-29 (10 words; word-specific).
  'jakuzzi': { text: 'ja-kús-si', lang: 'fil' },
  'jalousie': { text: 'ja-loo-see', lang: 'fil' },
  'jesuita': { text: 'e swit ta', lang: 'fil' },
  'jolo': { text: 'ho-ló', lang: 'fil' },
  'jose': { text: 'hoh-se', lang: 'fil' },
  'josue': { text: 'jo-swé', lang: 'fil' },
  'jubilee': { text: 'ju-bi-lee', lang: 'fil' },
  'juda': { text: 'juh dah', lang: 'fil' },
  'juliu': { text: 'hool yu', lang: 'fil' },
  'juniu': { text: 'hoon yoo', lang: 'fil' },
  // J sound sample batch 3 approved 2026-12-29 (10 words; word-specific).
  // Qwijote displays as Quijote via existing Supabase edit Q|quijote.
  'koadjutor': { text: 'kó-ad-ju-tór', lang: 'fil' },
  'jakulatoria': { text: 'ja-ku-la-tó-rya', lang: 'fil' },
  'jai-alai': { text: 'hi-alai', lang: 'fil' },
  'judiyu': { text: 'hood yu', lang: 'fil' },
  'judu': { text: 'judo', lang: 'fil' },
  'ju-jitsu': { text: 'ju-jí-tsu', lang: 'fil' },
  'jumper': { text: 'jamh-per', lang: 'fil' },
  'mahjong': { text: 'máh-jong', lang: 'fil' },
  'quijote': { text: 'ki-ho-te', lang: 'fil' },
  'qwijote': { text: 'ki-ho-te', lang: 'fil' },
  'alejandria': { text: 'ale-han-dri-ya', lang: 'fil' },
  // J sound sample batch 4 approved 2026-12-29 (10 words; word-specific).
  // Juan proper-noun respelling saved in Supabase word_edits (J|juan bautista,
  // san / J|juan bosco, san → Juan ...); keep both display and original keys.
  'francisco javier, st': { text: 'pran-sis-ko ha-byer', lang: 'fil' },
  'james, letter of': { text: 'james', lang: 'fil' },
  'john, st': { text: 'john', lang: 'fil' },
  'joie de vivre': { text: 'zhwa de viv', lang: 'fil' },
  'josephus, flavius': { text: 'josephus flavius', lang: 'fil' },
  'juan bautista, san': { text: 'huan bau-tis-ta', lang: 'fil' },
  'jwan bautista, san': { text: 'huan bau-tis-ta', lang: 'fil' },
  'juan bosco, san': { text: 'huan bos-ko', lang: 'fil' },
  'jwan bosco, san': { text: 'huan bos-ko', lang: 'fil' },
  'judas tadeo, san': { text: 'hu-das tadeyo', lang: 'fil' },
  'juez de paz': { text: 'hwes de paz', lang: 'fil' },
  'judas iscariote': { text: 'hu-das is-kar-yó-tè', lang: 'fil' },
  // J sound sample batch 5 approved 2026-12-29 (10 words; word-specific).
  // Juan .../Tay! headword respellings saved in Supabase word_edits; keep
  // display and original K keys for each.
  'jalapeno (sp': { text: 'ha-la-pé-nyo', lang: 'fil' },
  'juan damasceno, san': { text: 'hwán da-mas-cé-no', lang: 'fil' },
  'jwan damasceno, san': { text: 'hwán da-mas-cé-no', lang: 'fil' },
  'juan eudes, san': { text: 'hwan e-ú-des', lang: 'fil' },
  'jwan eudes, san': { text: 'hwan e-ú-des', lang: 'fil' },
  'juan crisostomo, san': { text: 'huan crisostomo', lang: 'fil' },
  'jwan crisostomo, san': { text: 'huan crisostomo', lang: 'fil' },
  'juan paulo i': { text: 'huan paulo moo-moo-na', lang: 'fil' },
  'jwan paulo i': { text: 'huan paulo moo-moo-na', lang: 'fil' },
  'juan paulo ii': { text: 'huan paulo ka-kad-wa', lang: 'fil' },
  'jwan paulo ii': { text: 'huan paulo ka-kad-wa', lang: 'fil' },
  'juan tamad': { text: 'huan tamad', lang: 'fil' },
  'jwan tamad': { text: 'huan tamad', lang: 'fil' },
  'juan tenosu': { text: 'huan te-nyo-su', lang: 'fil' },
  'jwan tenosu': { text: 'huan te-nyo-su', lang: 'fil' },
  'jus sanginis': { text: 'zhi swi zhi rest!', lang: 'fil' },
  'tay!': { text: 'tay', lang: 'fil' },
  'tay! interjektion': { text: 'tay', lang: 'fil' },
  // J sound sample batch 6 approved 2026-12-29 (3 approved; 8 respellings
  // saved in Supabase word_edits: bingbjng→bingbing, eskjna→eskína,
  // JudJt→Judit, sjbul→síbul, súngdo .adj→súngdo, tajd→taíd,
  // ven er ájble→venerable, ven -tríjku lu→ventrículo).
  'j,j': { text: 'j', lang: 'fil' },
  'j': { text: 'j', lang: 'fil' },
  'ven tojsa': { text: 'ben tóh-sa', lang: 'fil' },
  // J last-batch verification fixes approved 2026-12-29 (5 words).
  'bingbing': { text: 'bing-bing', lang: 'fil' },
  'judit': { text: 'joo-dit', lang: 'fil' },
  'sungdo': { text: 'súngdo', lang: 'fil' },
  'taid': { text: 'tahid', lang: 'fil' },
  'tajd': { text: 'tahid', lang: 'fil' },
  'venerable': { text: 'be-nè-ra-ble', lang: 'fil' },
  // C words review approved 2026-12-29 (c-words-1 + fix 1 + fix 2, 10/10).
  // The global c rule (c→s before e/i, else k) covers Cebú `se-bú`, ecuación
  // `e-kwa-syón`, capitán `ka-pi-tán`, Méxicu `mék-si-ku` on its own; these 6
  // word picks differ from the rule and are pinned here (owner comments:
  // acerádu "ah-se make abrupt", aceíte "ah she te", acción "acc abrupt",
  // Bacúlud "lud is lood", Bulacán "abrupt bula", wacsî "make wac abrupt").
  'acerádu': { text: 'ahse-rá-du', lang: 'fil' },
  'aceíte': { text: 'ah-she-té', lang: 'fil' },
  'acción': { text: 'aak-syón', lang: 'fil' },
  'bacúlud': { text: 'ba-kú-lood', lang: 'fil' },
  'bulacán': { text: 'boo-la-kán', lang: 'fil' },
  'wacsî': { text: 'wac-si', lang: 'fil' },
  // ng+e/i review approved 2026-12-29 (ng-ei-1 + fix 1–4, 10/10). Ángel-family
  // words keep the Filipino anghel h-style (owner: Ángel `áng-hel`, alánge
  // "ah láng he" → `ah-lánghe`, Evangelísta "e bang he lisa" → `e-banghelísta`);
  // ángeles is the raw spelling (owner: "make girl voice filipino"); the native
  // picks prefer the unaccented forms (angít `ah-ngit`, langís `la-ngis`,
  // singíl `si-ngil`) and arkángel `ar-ka-ngel`. ngéta + panalangin stay on the
  // automatic rules (owner picked the current output). Both the K spelling and
  // the printed/strip spelling are keys, as with the Juan entries.
  'ángel': { text: 'áng-hel', lang: 'fil' },
  'angel': { text: 'áng-hel', lang: 'fil' },
  'ángeles': { text: 'angeles', lang: 'fil' },
  'angeles': { text: 'angeles', lang: 'fil' },
  'arkángel': { text: 'ar-ka-ngel', lang: 'fil' },
  'arkangel': { text: 'ar-ka-ngel', lang: 'fil' },
  'arcángel': { text: 'ar-ka-ngel', lang: 'fil' },
  'arcangel': { text: 'ar-ka-ngel', lang: 'fil' },
  'evangelísta': { text: 'e-banghelísta', lang: 'fil' },
  'evangelista': { text: 'e-banghelísta', lang: 'fil' },
  'alánge': { text: 'ah-lánghe', lang: 'fil' },
  'alange': { text: 'ah-lánghe', lang: 'fil' },
  'angít': { text: 'ah-ngit', lang: 'fil' },
  'angit': { text: 'ah-ngit', lang: 'fil' },
  'langís': { text: 'la-ngis', lang: 'fil' },
  'langis': { text: 'la-ngis', lang: 'fil' },
  'singíl': { text: 'si-ngil', lang: 'fil' },
  'singil': { text: 'si-ngil', lang: 'fil' },
  // Vowel-sequences review approved 2026-12-29 (vowel-seq-1 + fix 1–2, 10/10).
  // The 286-word hiatus pool is NOT blanket-approved — the owner picked
  // word-specific readings: Spanish loans read as diphthongs/raw (aíre `ay-re`,
  // autór `au-tór`, automóbil `aw-to-mó-bil`), native ai words merged
  // (kaibát `kai-bat`, kailí `kai-li`), kaingin keeps hiatus with a question
  // mark for the final glottal/rise (owner picked the `?` clip), final-vowel
  // hiatus words glide or glue (aldéa `al-dé-ya`, banúa `bahnúa`). Two "respell"
  // comments are HEADWORD CORRECTIONS confirmed by the printed derived forms:
  // alái → alal (inalal, mamalal, malal...), bagúe → baguc (bagucan,
  // mamaguc...); their approved sounds are `alal` (raw) and `ba-guk`.
  'aíre': { text: 'ay-re', lang: 'fil' },
  'aire': { text: 'ay-re', lang: 'fil' },
  'autór': { text: 'au-tór', lang: 'fil' },
  'autor': { text: 'au-tór', lang: 'fil' },
  'automóbil': { text: 'aw-to-mó-bil', lang: 'fil' },
  'automobil': { text: 'aw-to-mó-bil', lang: 'fil' },
  'kaibát': { text: 'kai-bat', lang: 'fil' },
  'kaibat': { text: 'kai-bat', lang: 'fil' },
  'kailí': { text: 'kai-li', lang: 'fil' },
  'kaili': { text: 'kai-li', lang: 'fil' },
  'kaingin': { text: 'ka-í-ngin?', lang: 'fil' },
  'aldéa': { text: 'al-dé-ya', lang: 'fil' },
  'aldea': { text: 'al-dé-ya', lang: 'fil' },
  'banúa': { text: 'bahnúa', lang: 'fil' },
  'banua': { text: 'bahnúa', lang: 'fil' },
  'alái': { text: 'alal', lang: 'fil' },
  'alai': { text: 'alal', lang: 'fil' },
  'alal': { text: 'alal', lang: 'fil' },
  'bagúe': { text: 'ba-guk', lang: 'fil' },
  'bague': { text: 'ba-guk', lang: 'fil' },
  'baguc': { text: 'ba-guk', lang: 'fil' },
  // Multiword-phrases review approved 2026-12-29 (multiword-1 + fix 1–3,
  // 10/10; global hyphenation rule added in ttsRespelling). These 5 phrase
  // picks differ from the rule output; the other 5 approved phrases
  // (amánung síswan, Kámpo Sántu, dalágang búkid, Espiritu Santu,
  // Florante at Laura) are produced exactly by the rule.
  'ágwa bendíta': { text: 'agwa-bendita!', lang: 'fil' },
  'agwa bendita': { text: 'agwa-bendita!', lang: 'fil' },
  'ámor omniá vínsit': { text: 'ah-mor-om-nya-vin-sit', lang: 'fil' },
  'amor omnia vinsit': { text: 'ah-mor-om-nya-vin-sit', lang: 'fil' },
  'kánto gregoriánu': { text: 'kanto-gre-gor-yah-nu', lang: 'fil' },
  'kanto gregorianu': { text: 'kanto-gre-gor-yah-nu', lang: 'fil' },
  'canto gregoriano': { text: 'kanto-gre-gor-yah-nu', lang: 'fil' },
  'kára y krúz': { text: 'kara-yi-krus', lang: 'fil' },
  'kara y kruz': { text: 'kara-yi-krus', lang: 'fil' },
  'cara y cruz': { text: 'kara-yi-krus', lang: 'fil' },
  'kárro de gérra': { text: 'karro-de-gera', lang: 'fil' },
  'karro de gerra': { text: 'karro-de-gera', lang: 'fil' },
  'carro de gerra': { text: 'karro-de-gera', lang: 'fil' },
  // Florante at Laura: owner kept the f sound (the global f→p rule makes
  // it plorante, which the owner did not pick for this Spanish loan).
  'florante at laura': { text: 'florante-at-laura', lang: 'fil' },
  // Exclamations review approved 2026-12-29 (excl-1 + fix 1, 10/10). The
  // global "!"-retention rule in ttsRespelling reproduces Abá! `ah-bá!`,
  // Karámba! `ka-rám-ba!` and Burâ! `bu-ra!` on its own; these 7 picks
  // differ — the owner likes the question-mark lilt for short ones
  // (Ba! ba?, Ha! ha?), a raw word for Aró!/Aiyo!, the raih ending for
  // Aráy! (like kára y krúz "karaih krus"), a clear B with asking lilt for
  // Aybá! (Google softens intervocalic b), and the í-o glide miyó for
  // Diosmío!.
  'aró!': { text: 'Aró!', lang: 'fil' },
  'aro!': { text: 'Aró!', lang: 'fil' },
  'ba!': { text: 'ba?', lang: 'fil' },
  'aybá!': { text: 'ay-ba?', lang: 'fil' },
  'ayba!': { text: 'ay-ba?', lang: 'fil' },
  'ha!': { text: 'ha?', lang: 'fil' },
  'aiyo!': { text: 'aiyo!', lang: 'fil' },
  'aráy!': { text: 'ah-raih?', lang: 'fil' },
  'aray!': { text: 'ah-raih?', lang: 'fil' },
  'diosmío!': { text: 'dyos-miyó!', lang: 'fil' },
  'diosmio!': { text: 'dyos-miyó!', lang: 'fil' },
  // Letter/number entries review approved 2026-12-29 (letter-1, 10/10, no
  // rejections). The owner kept the plain current sound for B, E, W, Y and
  // picked letter names for A `ey`, D `dii`, F `ef`, L `el`, M `em`, N `en`
  // (word-specific — not a blanket letter-name rule). Keys: the comma-pair
  // headword and the single-letter form.
  'a, a': { text: 'ey', lang: 'fil' },
  'a': { text: 'ey', lang: 'fil' },
  'd, d': { text: 'dii', lang: 'fil' },
  'd': { text: 'dii', lang: 'fil' },
  'f, f': { text: 'ef', lang: 'fil' },
  'f': { text: 'ef', lang: 'fil' },
  'l, 1': { text: 'el', lang: 'fil' },
  'l': { text: 'el', lang: 'fil' },
  'm,m': { text: 'em', lang: 'fil' },
  'm': { text: 'em', lang: 'fil' },
  'n': { text: 'en', lang: 'fil' },
  // Apostrophe entries review approved 2026-12-29 (apostrophe-1, 4/4). The
  // apostrophe is read raw by the default rule (e.g. ari't → ah-ri'tá);
  // these picks glue or re-read instead (word-specific). seladór entry
  // (seladór, seladóra.' Var) matched the rule output so needs no override.
  "ari'tali": { text: 'ah-ri-tá-li', lang: 'fil' },
  "nanu't nánu": { text: 'nanu\'t nanu', lang: 'fil' },
  "nanu't nanu": { text: 'nanu\'t nanu', lang: 'fil' },
  "maitre d'hotel, pi": { text: 'maitre-dotél!', lang: 'fil' },
  // OCR-like odd caps review approved 2026-12-29 (odd-caps-1, 5 approve / 5
  // reject). Approved picks needing overrides: AGTÁCA `ág-tá-ka` (accent on
  // the first syllable), LeonXIII `león-trece` (XIII read as trece), ZipKode
  // `sip-kod` (final k). KOLA `kó-la` and IHS `ihs` matched the rule output
  // (no override). The 5 rejects are spelling "respell" notes (alauH→alaulí,
  // kaHs→Calís, kuHs→culís, MayDay→May Day, SanLwís→San Luis, ZipKode→Zip
  // Code) — headword corrections handled in the fix round.
  'agtáca': { text: 'ág-tá-ka', lang: 'fil' },
  'agtaca': { text: 'ág-tá-ka', lang: 'fil' },
  'leonxiii': { text: 'león-trece', lang: 'fil' },
  'zipkode': { text: 'sip-kod', lang: 'fil' },
  // Odd-caps fix rounds approved 2026-12-29 (odd-caps-1-fix 1–3, 10/10).
  // Headword corrections from the owner's "respell" comments: alauH → alaulí,
  // kaHs → Calís, kuHs → culís, MayDay → May Day, SanLwís → San Luis. Sounds
  // approved: alaulí `ah-la-ú-li`, Calís `ka-lis!`, May Day `may-day`,
  // San Luis `san-luis`, culís `ku-lis` (ku must be quick/short — owner
  // "mabilis ku"). Keys cover old and corrected spellings.
  'alaulí': { text: 'ah-la-ú-li', lang: 'fil' },
  'alauli': { text: 'ah-la-ú-li', lang: 'fil' },
  'alauh': { text: 'ah-la-ú-li', lang: 'fil' },
  'calís': { text: 'ka-lis!', lang: 'fil' },
  'calis': { text: 'ka-lis!', lang: 'fil' },
  'cahs': { text: 'ka-lis!', lang: 'fil' },
  'kahs': { text: 'ka-lis!', lang: 'fil' },
  'culís': { text: 'ku-lis', lang: 'fil' },
  'culis': { text: 'ku-lis', lang: 'fil' },
  'cuhs': { text: 'ku-lis', lang: 'fil' },
  'kuhs': { text: 'ku-lis', lang: 'fil' },
  'may day': { text: 'may-day', lang: 'fil' },
  'mayday': { text: 'may-day', lang: 'fil' },
  'san luis': { text: 'san-luis', lang: 'fil' },
  'sanluis': { text: 'san-luis', lang: 'fil' },
  'sanlwís': { text: 'san-luis', lang: 'fil' },
  'sanlwis': { text: 'san-luis', lang: 'fil' },
  // Audio review queue source double-check 2026-12-30: owner correction
  // mézzu → mézzo (loanword keeps final -o). Sound approved in
  // audio-review-queue-1-fix2: raw Google fil "met zo" (owner rejected
  // "mez-zo" with comment "met zo", then approved the "met zo" sample).
  // Keep old and corrected spellings on the same sound.
  'mézzo': { text: 'met zo', lang: 'fil' },
  'mezzo': { text: 'met zo', lang: 'fil' },
  'mézzu': { text: 'met zo', lang: 'fil' },
  'mezzu': { text: 'met zo', lang: 'fil' },
  // Owner audio review queue 2026-12-30: bagul/bagut/baguc-bagucan —
  // "gu" sounds dyu (dju): bagul -> ba-dyul, bagut -> ba-dyut.
  'bagul': { text: 'ba-dyul', lang: 'fil' },
  'bagúl': { text: 'ba-dyul', lang: 'fil' },
  'bagut': { text: 'ba-dyut', lang: 'fil' },
  'bagút': { text: 'ba-dyut', lang: 'fil' },
  'baguk-bagúkan': { text: 'ba-dyuk-ba-dyú-kan', lang: 'fil' },
  'baguc-bagucan': { text: 'ba-dyuk-ba-dyú-kan', lang: 'fil' },
  // Owner 2026-12-30: gutgut (gutgút) — TTS reads "gut" as English gut
  // (/gʌt/, "gut feeling") and the 2nd gut as "dyut". Owner: both "gut"
  // syllables must have the same value ("go-owt"): goot-goot.
  'gutgut': { text: 'goot-goot', lang: 'fil' },
  'gutgút': { text: 'goot-goot', lang: 'fil' },
  // Owner 2026-12-30: gulguria — TTS read "gul dyu riya"; must be
  // "gul gu rya" (gool-gu-rya, gu as /gu/ not dyu).
  'gulguria': { text: 'gool-gu-rya', lang: 'fil' },
  'gulgúria': { text: 'gool-gu-rya', lang: 'fil' },
  // Owner 2026-12-30: gutus — "tus" sounded "tuous"; short tus.
  // "kung ano spelling yun lang ang sound": short u, no lengthening.
  'gutus': { text: 'gu-tus', lang: 'fil' },
  'gutús': { text: 'gu-tus', lang: 'fil' },
  'gutul': { text: 'gu-tul', lang: 'fil' },
  'gutúl': { text: 'gu-tul', lang: 'fil' },
  // Owner 2026-12-30: gutut — "tut" should sound "toot" (as in boot) with
  // the final t kept ("sa tut nawawala ang t"): gu-too-t.
  'gutut': { text: 'gu-toot', lang: 'fil' },
  'gutút': { text: 'gu-toot', lang: 'fil' },
  // Owner 2026-12-30: gulyak — not separate "gu-li ac"; sound as spelled
  // gulyak ("gul-yak").
  'guliac': { text: 'gul-yak', lang: 'fil' },
  'gulyak': { text: 'gul-yak', lang: 'fil' },
  // Owner 2026-12-30: ungul — say "ung-ul" (ng coda), not "u-ngul" (ul).
  'ungul': { text: 'ung-ul', lang: 'fil' },
  'úngul': { text: 'ung-ul', lang: 'fil' },
  // Owner 2026-12-30: guyud — sound per spelling gu-yud (short u), not gú-yud.
  'guyud': { text: 'gu-yud', lang: 'fil' },
  'gúyud': { text: 'gu-yud', lang: 'fil' },
};

// Apply the headword pronunciation values across the dictionary for the
// Filipino girl voice:
// - keep the K acute accents so the TTS hears stress/length;
// - strip circumflex/grave vowels, which the TTS misreads (babâ -> "bab");
// - keep every syllable intact (no vowel dropping), like the owner's samples;
// - syllable-aware rollout (v216, from the owner's critical-mass review
//   corpus): split the K spelling into syllables with G2P-aligned rules and
//   join them with hyphens so the TTS says each syllable cleanly
//   (e.g. danúm -> da-núm, alangán -> a-la-ngán, alingóngu -> a-li-ngó-ngú);
// - hard g in the English-looking "-ging" syllable: ging -> ghing
//   (alíngging -> a-líng-ghing, owner-approved gh spelling);
// - word-final unaccented "-ngu" -> "-ngú" so the TTS says the syllable
//   instead of spelling the letters N G U;
// - owner default-stress rule (2026-12-29): unaccented multisyllabic headwords
//   get an acute accent on the default-stressed syllable (penult; Spanish
//   loans ending in a consonant other than -n/-s take final stress);
// - PERMANENT owner rule (2026-12-29): every headword starting with a/A has
//   its first syllable "a" sounded as "ah" (agas → ah-gas, alintana →
//   ah-lin-tá-na).
const TTS_VOWELS = 'aeiouáéíóúàèìòù';
const TTS_R_STOPS = 'bpdfgtk';
const TTS_L_STOPS = 'bpdfgk';

function ttsTokens(word) {
  const tokens = [];
  for (let i = 0; i < word.length; ) {
    const ch = word[i];
    const next = word[i + 1] || '';
    if (TTS_VOWELS.includes(ch)) {
      tokens.push({ t: ch, vowel: true });
      i += 1;
    } else if (ch === 'n' && next === 'g' && word[i + 2] !== 'r') {
      tokens.push({ t: 'ng', vowel: false });
      i += 2;
    } else if (ch === 'q' && next === 'u') {
      tokens.push({ t: 'qu', vowel: false });
      i += 2;
    } else if (ch === 't' && next === 's') {
      // Owner global ch→ts rule: keep the affricate as one onset token
      // (achára → a-tsá-ra, facháda → pa-tsá-da).
      tokens.push({ t: 'ts', vowel: false });
      i += 2;
    } else if (
      next &&
      ('wy'.includes(next) ||
        (next === 'r' && TTS_R_STOPS.includes(ch)) ||
        (next === 'l' && TTS_L_STOPS.includes(ch)))
    ) {
      // Keep glides (bw, tw, dw, ly, py...) and valid stop+liquid onsets
      // (gr, tr, kl, pl...) together like the owner-approved syllable
      // respellings (alim-bwág, ba-lin-twád, ka-sun-dwan). Do not join
      // tl/dl (mit-là, not mi-tlà; at-lo).
      tokens.push({ t: ch + next, vowel: false });
      i += 2;
    } else {
      tokens.push({ t: ch, vowel: false });
      i += 1;
    }
  }
  return tokens;
}

// Same syllable split as src/g2p.js syllabify(): a single consonant between
// vowels goes with the next syllable; in a cluster the last consonant goes
// with the next syllable and the rest stay as coda.
function ttsSyllables(word) {
  const tokens = ttsTokens(word);
  const syllables = [];
  let current = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const item = tokens[i];
    if (!item.vowel) {
      current.push(item);
      continue;
    }
    current.push(item);
    const cluster = [];
    let j = i + 1;
    while (j < tokens.length && !tokens[j].vowel) {
      cluster.push(tokens[j]);
      j += 1;
    }
    if (j < tokens.length) {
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
  return syllables.map((syll) => {
    const text = syll.map((tok) => tok.t).join('');
    // Hard g in the English-looking "-ging" syllable (owner: dzing -> g).
    if (text === 'ging') return 'ghing';
    if (text === 'gíng') return 'ghíng';
    return text;
  });
}

export function ttsRespelling(text) {
  // Owner rule (2026-12-28): multi-headword entries use the primary (first)
  // headword only for the automatic TTS respelling too.
  let clean = String(text || '')
    .split(/[(\[,;/|]/)[0]
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s,;:.!?*_\]]+$/g, '')
    .toLowerCase();
  if (!clean) return '';
  // Owner rule (2026-12-29, excl-1 review — 7/7 approved picks kept their
  // trailing punctuation): exclamation entries keep the "!" in the TTS text
  // so the Google girl voice reads them with exclamation energy (Abá! →
  // ah-bá!, Karámba! → ka-rám-ba!). Question-mark lilt picks (Ba! → ba?,
  // Ha! → ha?, Aráy! → ah-raih?, Aybá! → ay-ba?) are word overrides that
  // win before this rule.
  const hadBang = /!\s*$/.test(String(text || '').split(/[(\[,;/|]/)[0].trim());
  // Junk punctuation fix (2026-12-31): strip non-letter symbols that Google
  // TTS reads literally (^ » ¿ _ . inside words) but keep apostrophes, hyphens
  // and spaces. E.g. de.^ -> de, estéro.» -> estéro, pungsú¿ -> pungsú.
  const cleanForPunct = clean.replace(/[^\p{L}\p{M}'\- ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  if (cleanForPunct) clean = cleanForPunct;
  // Circumflex vowels are stripped (Google TTS misreads babâ as "bab");
  // grave vowels are kept: à è ì ò ù mark a stressed short final vowel + glottal
  // (owner-approved mal-dà / mit-là).
  // Umlaut (2026-12-30): old/Spanish u (güe = gwe, ungüento, vergüenza).
  const plain = { â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', ü: 'u', ö: 'u' };
  // Spanish güe (ungüento): split n-g so the g is a hard /g/ + w
  // (oong-gwen-to = "oong-GHEN-toh"), not the ng digraph /ŋ/.
  const umlautSplit = clean.replace(/ngü(?=[eiéí])/g, 'n-gü');
  const respelled = [...umlautSplit].map((c) => plain[c] || c).join('');
  // Owner-confirmed global sound rules for the Google girl voice (2026-12-28):
  // f→p (native speakers say p), v→b, z→s, x→ks, ch→ts, ll→ly, ñ→ny.
  const mapped = respelled
    .replace(/ll/g, 'ly')
    .replace(/ñ/g, 'ny')
    .replace(/ch/g, 'ts')
    // Owner global c rule (2026-12-29, c-words-1 review batch): c → s before
    // e/i (Cebú → se-bú, ecuación → e-kwa-syón), c → k elsewhere (capitán →
    // ka-pi-tán, Méxicu → mék-si-ku). Mirrors the g2p display-IPA c rule
    // (c→s before e/i, else k); grave è/ì count as e/i like g2p's baseVowel.
    // Word picks that differ from this rule live in SPEAK_OVERRIDES below.
    .replace(/c(?=[eéiíèì])/g, 's')
    .replace(/c/g, 'k')
    .replace(/f/g, 'p')
    .replace(/v/g, 'b')
    .replace(/z/g, 's')
    .replace(/x/g, 'ks')
    // Qu/Qui spelling kept (owner rule 2026-12-28): Spanish qu before e/i is
    // a k sound (Aquino → a-ki-no, Quijote → ki-jo-te); other q → k (qua →
    // kwa, Quran → ku-ran, Quo vadis → kwo...).
    .replace(/qu(?=[eiéí])/g, 'k')
    .replace(/q/g, 'k');
  // Owner rule (2026-12-29, multiword-1 review — 6/6 approves, all picked
  // clips hyphenated): multiword phrases read as ONE hyphenated unit. Each
  // word keeps its natural Google reading — accents stripped, glide i/u→y/w
  // still applied, no added syllable hyphens or default stress — and the
  // words are joined by single hyphens (espiritu-santu, florante-at-laura).
  // Word-specific phrase picks (ágwa bendíta !, Ámor ah-start + nyá split,
  // Kánto Gregoriánu gre-gor-yah-nu, kára y krúz yi, kárro de gérra gera)
  // live in SPEAK_OVERRIDES and win before this rule.
  if (/ /.test(clean)) {
    const phraseOut = mapped.split(/ +/).map((w) => {
      const plain = [...w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
      return plain.map((c, ci, arr) => {
        const nx = arr[ci + 1];
        if ((c === 'i' || c === 'u' || c === 'ü' || c === 'ö') && nx && TTS_VOWELS.includes(nx)) return c === 'i' ? 'y' : 'w';
        return c;
      }).join('');
    }).join('-');
    return hadBang ? phraseOut + '!' : phraseOut;
  }
  // In "ngr" spellings (kongrésu, ingrátu, engranáhe...) Google fil reads
  // "ng" as /ŋ/ and drops the hard /g/ before r. Split ng-gr so it says a
  // clear hard /gr/ onset, matching the IPA rule; plain "gr" words already
  // get a hard /gr/ from the spelling.
  const linked = mapped.replace(/ngr/g, 'ng-gr');
  // Syllable-aware hyphenation for every letter run (words, including words
  // inside phrases and hyphenated headwords). Non-letter punctuation, spaces
  // and existing hyphens are kept as separators.
  const parts = linked.split(/(\p{L}+)/u);
  const letterRuns = [];
  parts.forEach((part, index) => {
    if (part && /^\p{L}+$/u.test(part)) letterRuns.push(index);
  });
  const lastRun = letterRuns[letterRuns.length - 1];
  const firstRun = letterRuns[0];
  // Owner default-stress rule (2026-12-29): applies only when the headword has
  // no printed stress/length diacritic at all.
  const hasStressMark = /[áéíóúâêîôûàèìòù]/.test(clean);
  const loanFinalStress = isLoanFinalStressWord(clean) && !hasPenultLoanEnding(clean);
  const ACUTE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
  const accentFirstVowel = (syll) => syll.replace(/[aeiou]/, (v) => ACUTE[v] || v);
  // Hyphenated unaccented headword (2026-12-31): the default-stress rule
  // applies to the whole word, not per part (ak-klis -> ák-klis, sad-dya ->
  // sád-dya, kun-nyat -> kún-nyat). Count syllables across all letter runs
  // and pick the penult (or final for loan words).
  const glidePart = (part) => [...part].map((c, ci) => {
    const nx = part[ci + 1];
    if ((c === 'i' || c === 'u' || c === 'ü' || c === 'ö') && nx && TTS_VOWELS.includes(nx)) return c === 'i' ? 'y' : 'w';
    return c;
  }).join('');
  const syllCounts = parts.map((part) => (part && /^\p{L}+$/u.test(part) ? ttsSyllables(glidePart(part)).length : 0));
  const syllTotal = syllCounts.reduce((a, b) => a + b, 0);
  let globalStressRun = -1;
  let globalStressSyll = -1;
  if (!hasStressMark && syllTotal > 1) {
    const target = loanFinalStress ? syllTotal - 1 : syllTotal - 2;
    let acc = 0;
    for (let ri = 0; ri < parts.length; ri += 1) {
      if (!syllCounts[ri]) continue;
      if (target < acc + syllCounts[ri]) {
        globalStressRun = ri;
        globalStressSyll = target - acc;
        break;
      }
      acc += syllCounts[ri];
    }
  }
  const out = parts
    .map((part, index) => {
      if (!part || !/^\p{L}+$/u.test(part)) return part;
      // Owner global vowel-glide rule: unstressed i/u before another vowel
      // becomes y/w (kampánia → kampánya, pasíliu → pasílyu, funsión → funsyón).
      const glided = [...part].map((c, ci) => {
        const nx = part[ci + 1];
        if ((c === 'i' || c === 'u' || c === 'ü' || c === 'ö') && nx && TTS_VOWELS.includes(nx)) return c === 'i' ? 'y' : 'w';
        return c;
      }).join('');
      // Owner diphthong rule (2026-12-30, baiki "ba ay ki"): unstressed i/u
      // after a vowel with a consonant/end after it is an off-glide:
      // báiki -> báy-ki, kaibát -> kay-bát, laing -> layng.
      const diph = glided.replace(/([aáàâeéèêoóòôuúùû])([iu])(?![aeiouáéíóúàèìòùâêîôû])/g, (m, v, g) => v + (g === 'i' ? 'y' : 'w'));
      const syllables = ttsSyllables(diph);
      if (!syllables.length) return part;
      if (index === lastRun && syllables[syllables.length - 1] === 'ngu') {
        syllables[syllables.length - 1] = 'ngú';
      }
      // PERMANENT owner rule (2026-12-29, Batch 3 estánte comment): every
      // headword ending in -te sounds tè (short open e, no "ey" glide).
      if (index === lastRun && syllables[syllables.length - 1] === 'te') {
        syllables[syllables.length - 1] = 'tè';
      }
      // Closed-syllable u→oo rule reverted (2026-12-30): owner — gutul "tul"
      // became "tuol" with oo. Keep plain u; gutgut/gulguria use overrides.
      // Owner 2026-12-30 (sacab: no diacritic but long sa): default stress is
      // NOT written as an acute accent (acute lengthens vowels in TTS).
      // Accents come only from the printed spelling; stress is left to the voice.
      let stressIdx = -1;
      // PERMANENT owner rule (2026-12-29): headwords starting with a/A — the
      // first syllable "a" sounds "ah" (agas → ah-gas, alintana → ah-lin-tá-na).
      if (index === firstRun && syllables[0] === 'a') {
        syllables[0] = 'ah';
        if (stressIdx === 0) stressIdx = -1; // "ah" already carries the clear initial a
      }
      // Owner rule (2026-12-30, audio-review-queue (1) CSV, utút "ooh"
      // precedent): word-initial u/ú sounds "oo" (uran → oo-rán, úray →
      // óo-ray), not the letter name "yu".
      // Owner 2026-12-30: uran "nagiging ooran, dapat short u lang" → u-rán;
      // upa "naging oopa" → u-pa. Initial u stays plain short u (the old
      // "initial u → oo" rule is removed; only ung→oong applies).
      // Spanish ungüento = oong-GHEN-toh (owner).
      // Initial ú/ù is short u in TTS (accent lengthens wrongly): úpa → u-pa,
      // úray → u-ray, úki → u-ki (owner 2026-12-30).
      if (index === firstRun && /^[úù]/.test(syllables[0])) {
        syllables[0] = 'u' + syllables[0].slice(1);
      }
      if (index === firstRun && /^ungü/i.test(clean) && /^u/.test(syllables[0])) {
        // Spanish ungüento = oong-GHEN-toh (owner).
        syllables[0] = 'oo' + syllables[0].slice(1);
      }
      // Owner 2026-12-30 "short u lahat": u is plain short u everywhere
      // (ungul → un-gul? no: úngul = u-ngul; upung → u-pung). The ung→oong
      // rule is removed; only the general u vowel stays plain.
      if (stressIdx >= 0) syllables[stressIdx] = accentFirstVowel(syllables[stressIdx]);
      // Owner 2026-12-30 "short u lahat": u/ú/ù are always short u in TTS
      // (accent would make Google read the vowel long): búngsul → bung-sul,
      // sumpúng → sum-pung, úray → u-ray, útút → u-tut.
      for (let si = 0; si < syllables.length; si += 1) {
        syllables[si] = syllables[si].replace(/[úù]/g, 'u');
      }
      return syllables.join('-');
    })
    .join('');
  // Prefix entry (2026-12-31): trailing hyphen (mang-, pal-, tagá-) is a
  // prefix marker, not a sound — drop it so the TTS says the prefix cleanly.
  const trimmed = out.replace(/-\s*$/, '');
  return hadBang ? trimmed + '!' : trimmed;
}

function resolveSpeech(text, originalText, forceEdited = false) {
  const exact = String(originalText || text || '').normalize('NFC').toLowerCase().trim();
  const key = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  // When the owner edited the headword, ignore the old word's stripped-key
  // override (e.g. old bira -> biraá) so the edited spelling drives the sound.
  const override = SPEAK_OVERRIDES[exact] || (forceEdited ? null : SPEAK_OVERRIDES[key]);
  if (override) return { ...override, original: text };
  const respelled = ttsRespelling(originalText || text) || text;
  return { text: respelled, lang: null, original: text };
}

let audioCtx = null;
function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  return audioCtx;
}

function tone(c, when, dur, f1, f2, gain = 0.12, type = 'sawtooth') {
  const osc1 = c.createOscillator();
  const osc2 = c.createOscillator();
  const g = c.createGain();
  const g2 = c.createGain();
  osc1.type = type;
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(f1, when);
  osc2.frequency.setValueAtTime(f2, when);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.02);
  g.gain.setValueAtTime(gain, when + Math.max(0.03, dur - 0.03));
  g.gain.linearRampToValueAtTime(0, when + dur);
  g2.gain.setValueAtTime(0, when);
  g2.gain.linearRampToValueAtTime(gain * 0.9, when + 0.02);
  g2.gain.setValueAtTime(gain * 0.9, when + Math.max(0.03, dur - 0.03));
  g2.gain.linearRampToValueAtTime(0, when + dur);
  osc1.connect(g).connect(c.destination);
  osc2.connect(g2).connect(c.destination);
  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + dur + 0.02);
  osc2.stop(when + dur + 0.02);
}

function noise(c, when, dur, freq, q = 1.5, gain = 0.1) {
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.linearRampToValueAtTime(0, when + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(when);
  src.stop(when + dur + 0.01);
}

function speakConsonant(c, ch, when) {
  const d = 0.055;
  if (ch === 'p') { noise(c, when + 0.03, 0.02, 900, 1.2, 0.12); return 0.06; }
  if (ch === 't') { noise(c, when + 0.03, 0.02, 3200, 1.2, 0.12); return 0.06; }
  if (ch === 'k') { noise(c, when + 0.03, 0.025, 1800, 1.2, 0.12); return 0.06; }
  if (ch === 'b') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 700, 1.2, 0.08); return 0.06; }
  if (ch === 'd') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 2800, 1.2, 0.08); return 0.06; }
  if (ch === 'ɡ' || ch === 'g') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 1500, 1.2, 0.08); return 0.06; }
  if (ch === 's') { noise(c, when, 0.09, 5500, 2, 0.1); return 0.1; }
  if (ch === 'h') { noise(c, when, 0.07, 1200, 0.8, 0.08); return 0.08; }
  if (ch === 'm' || ch === 'n' || ch === 'ŋ') { tone(c, when, 0.065, 230, 900, 0.06, 'sine'); return 0.07; }
  if (ch === 'l') { tone(c, when, 0.065, 320, 1100, 0.07); return 0.07; }
  if (ch === 'r') { tone(c, when, 0.065, 320, 1350, 0.07); return 0.07; }
  if (ch === 'w') { tone(c, when, 0.07, 340, 750, 0.08); return 0.075; }
  if (ch === 'j' || ch === 'y') { tone(c, when, 0.07, 280, 2200, 0.08); return 0.075; }
  if (ch === 'ʔ') { return 0.04; }
  return 0;
}

export function playIpa(ipaText) {
  const c = ctx();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const syllables = String(ipaText || '').split('.');
  let t = c.currentTime + 0.05;
  for (const raw of syllables) {
    let syl = raw;
    const stressed = syl.includes('ˈ');
    syl = syl.replace('ˈ', '');
    const longVowel = syl.includes('ː');
    syl = syl.replace(/ː/g, '');
    const glottal = syl.includes('ʔ');
    syl = syl.replace(/ʔ/g, '');
    const chars = [...syl];
    const vowelIdx = chars.findIndex((x) => VOWEL_FORMANTS[x]);
    if (vowelIdx === -1) {
      for (const ch of chars) t += speakConsonant(c, ch, t);
      continue;
    }
    for (let i = 0; i < vowelIdx; i += 1) t += speakConsonant(c, chars[i], t);
    const form = VOWEL_FORMANTS[chars[vowelIdx]];
    const dur = 0.07 + (stressed ? 0.09 : 0) + (longVowel ? 0.08 : 0);
    tone(c, t, dur, form[0], form[1], stressed ? 0.15 : 0.11);
    t += dur;
    for (let i = vowelIdx + 1; i < chars.length; i += 1) t += speakConsonant(c, chars[i], t);
    if (glottal) t += 0.045;
    t += 0.02;
  }
  return true;
}

// Turn a short IPA string from the admin into a Google-fil-friendly respelling
// for previewing the IPA with the online voice. Approximate only: Google TTS
// does not read IPA symbols or true length/glottal marks.
export function ipaToRespelling(ipaText) {
  const map = {
    a: 'a', e: 'e', ɛ: 'e', i: 'i', o: 'o', u: 'oo', ə: 'uh',
    p: 'p', b: 'b', t: 't', d: 'd', k: 'k', ɡ: 'g', g: 'g', s: 's',
    m: 'm', n: 'n', ŋ: 'ng', l: 'l', r: 'r', w: 'w', j: 'y', h: 'h',
  };
  return String(ipaText || '')
    .replace(/^\/+|\/+$/g, '')
    .split('.')
    .map((syllable) => {
      let out = '';
      const chars = [...syllable];
      for (let i = 0; i < chars.length; i += 1) {
        const ch = chars[i];
        if (ch === 'ˈ' || ch === 'ʔ' || ch === ' ' || ch === '̯') continue;
        if (ch === 'ː' || ch === '̆') continue;
        if (ch === 'ᵊ' || (ch === 'ə' && chars[i + 1] === '̆')) {
          // Extra-short schwa: Google fil has no shorter syllable than a
          // single open a, and it keeps "uh" too long.
          out += 'a';
          if (ch === 'ə') i += 1;
          continue;
        }
        const long = chars[i + 1] === 'ː';
        if (long) i += 1;
        if (ch === 'a') out += long ? 'aa' : 'a';
        else if (ch === 'e' || ch === 'ɛ') out += long ? 'ee' : 'e';
        else if (ch === 'i') out += long ? 'ee' : 'i';
        else if (ch === 'o') out += long ? 'oo' : 'o';
        else if (ch === 'u') out += 'oo';
        else if (ch === 'ə') out += 'uh';
        else out += map[ch] || ch;
      }
      return out.trim();
    })
    .filter(Boolean)
    .join('-');
}

// Hear an IPA string via Google fil when online, using the respelling above;
// fall back to the built-in IPA tones when offline/blocked. Used by admin
// "Test IPA" and by Listen when an IPA override is saved/typed.
export function playIpaTest(ipaText) {
  const say = ipaToRespelling(ipaText);
  if (!say || typeof Audio === 'undefined' || navigator.onLine === false) return playIpa(ipaText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playIpa(ipaText);
  };
  try {
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fil&q=' +
      encodeURIComponent(say);
    const audio = new Audio(url);
    try { audio.playbackRate = 1.2; } catch {}
    try { audio.referrerPolicy = 'no-referrer'; } catch {}
    audio.onerror = fallback;
    audio.onstalled = fallback;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(fallback);
    return true;
  } catch {
    return fallback();
  }
}

// Owner-approved pronunciation recordings take priority over generated TTS.
// 'bábâ': built from the raw Google fil "bábà" clip (B closest to proper b),
// final vowel lengthened (0.75x) and cut sharply for a strong final glottal
// stop; owner picked it from the baba-glottal samples.
// 'sumpúng': raw Google fil "soompong" — owner picked it as the best
// representation of the attached Media Dictionary sumpung.mp3 reference
// (timing and phonetics near-match). Played at 1.0x from the hosted file.
// 'karát': raw Google fil "ka-raat" — owner picked it as the best sample
// after comparing with the attached Media Dictionary/karat.mp3 reference.
// Played at 1.0x from the hosted file.
// 'kabúg': raw Google fil "kabug?" — owner picked it as the best sample after
// comparing with the attached Media Dictionary/kabug.mp3 reference. Played at
// 1.0x from the hosted file.
// 'salabadiúc': raw Google fil "salabadyúc" — owner picked Raw salabadyúc as
// the baseline after comparing with Media Dictionary/salabadiuc.mp3. Played
// at 1.0x from the hosted file.
// 'lipúru': "leepúru refmatch tempo 1.12" — owner picked it from the
// lee-pú-ru samples after comparing with Media Dictionary/lipuru.mp3. Hosted
// as an MP3; plays at 1.0x.
// 'kawáli': raw Google fil "kawali" — owner picked the raw kawali sample
// after comparing with Media Dictionary/kawali.mp3. Played at 1.0x from the
// hosted file.
// 'abú': raw Google fil "ah-bú" — owner picked Raw ah-bú after comparing
// with Media Dictionary/abu.mp3. Played at 1.0x from the hosted file.
// 'ábut': raw Google fil "uhhh-boot" — owner picked Raw uhhh-boot after
// comparing with Media Dictionary/abut.mp3. Played at 1.0x from the hosted
// file.
// 'papák': raw Google fil "pa-paak" — owner picked Raw pa-paak from the papák
// candidates. Played at 1.0x from the hosted file.
// 'gangréna': raw Google fil "ganggrenah" — owner picked Raw ganggrenah from
// the strong-gre samples (compact, no hyphen, hard /gr/). Played at 1.0x from
// the hosted file.
// 'engranáhe': raw Google fil "enggranahi" — owner picked the nearest raw
// engine candidate against Media Dictionary/engranahi.mp3 (compact double g
// hard /gr/, final /hi/). Played at 1.0x from the hosted file.
// 'maldà' / 'mitlà': raw Google fil "mal-dà" / "mit-là" — owner approved both
// in the malda-mitla review page (2026-12-26). Played at 1.0x from the hosted
// files.
// Exact accented keys keep babâ and bába on their own pronunciations. patakal
// stays on the app TTS for now (owner kept TTS 2026-12-29); animál approved
// girl-voice imitation "ah-ni-màl" 2026-12-29.
const RECORDED_AUDIO = {
  'animál': '/audio/animal.mp3',
  'bábâ': '/audio/baba.mp3',
  'sumpúng': '/audio/sumpung.mp3',
  'karát': '/audio/karat.mp3',
  'kabúg': '/audio/kabug.mp3',
  'salabadiúc': '/audio/salabadiuc.mp3',
  'lipúru': '/audio/lipuru.mp3',
  'kawáli': '/audio/kawali.mp3',
  'abú': '/audio/abu.mp3',
  'ábut': '/audio/abut.mp3',
  'papák': '/audio/papak.mp3',
  'gangréna': '/audio/gangrena.mp3',
  'engranáhe': '/audio/engranahe.mp3',
  'birá': '/audio/bira.mp3',
  'binulû': '/audio/binulu.mp3',
  'bíu': '/audio/biu.mp3',
  'bíngut': '/audio/bingut.mp3',
  'batic-cuás': '/audio/baticcuas.mp3',
  'baticóla': '/audio/baticola.mp3',
  'baticóbre': '/audio/baticobre.mp3',
  'bateâ': '/audio/batya.mp3',
  'bal-lyán': '/audio/ballyan.mp3',
  'balyán': '/audio/ballyan.mp3',
  'batíbut': '/audio/batibut.mp3',
  'binángal': '/audio/binangal.mp3',
  'buklát': '/audio/buklat.mp3',
  'bíray': '/audio/biray.mp3',
  'tútug': '/audio/tutug.mp3',
  'pabústa': '/audio/pabusta.mp3',
  'yukúb': '/audio/yukub.mp3',
  'alangán': '/audio/alangan.mp3',
  'saldák': '/audio/saldak.mp3',
  'kaláwat': '/audio/kalawat.mp3',
  'musál': '/audio/musal.mp3',
  'gamgám': '/audio/gamgam.mp3',
  'dámak': '/audio/damak.mp3',
  'lumbé': '/audio/lumbe.mp3',
  'bakukû': '/audio/bakuku.mp3',
  'banglé': '/audio/bangle.mp3',
  'babáyi': '/audio/babayi.mp3',
  'baláwis': '/audio/balawis.mp3',
  'granolítik': '/audio/granolitik.mp3',
  'alimpungátan': '/audio/alimpungatan.mp3',
  'balisusû': '/audio/balisusu.mp3',
  'aklát': '/audio/aklat.mp3',
  'ungría': '/audio/ungria.mp3',
  'alatâ': '/audio/alata.mp3',
  'bwágan': '/audio/bwagan.mp3',
  'balintwád': '/audio/balintwad.mp3',
  'kasundwan': '/audio/kasundwan.mp3',
  'klasífika': '/audio/klasifika.mp3',
  'absî': '/audio/absi.mp3',
  'asdô': '/audio/asdo.mp3',
  'alimbwág': '/audio/alimbwag.mp3',
  'kapunt': '/audio/kapurit.mp3',
  'kundant': '/audio/kundarit.mp3',
  'dambwála': '/audio/dambwala.mp3',
  'biradór': '/audio/birador.mp3',
  'alimbubú': '/audio/alimbubu.mp3',
  'bugnút': '/audio/bugnut.mp3',
  'alímbwáng': '/audio/alimbuang.mp3',
  'bitasâ': '/audio/bitasa.mp3',
  'alimbúke': '/audio/alimbuke.mp3',
  'biráng': '/audio/birang.mp3',
  'alimbúyu': '/audio/alimbuyu.mp3',
  'alimít': '/audio/alimit.mp3',
  'alipátpat': '/audio/alipatpat.mp3',
  'alinlángan': '/audio/alinlangan.mp3',
  'alinggatúng': '/audio/alinggatung.mp3',
  'alíngging': '/audio/alingging.mp3',
  'alimpúyu': '/audio/alimpuyu.mp3',
  'alimúm': '/audio/alimum.mp3',
  'alingíng': '/audio/alinging.mp3',
  'alimpuyút': '/audio/alimpuyut.mp3',
  'alipís': '/audio/alipis.mp3',
  'alingóngu': '/audio/alingongo.mp3',
  'maldà': '/audio/malda.mp3',
  'mitlà': '/audio/mitla.mp3',
  'alipsusû': '/audio/alipsusu.mp3',
  'alístu': '/audio/alistu.mp3',
  'aliswág': '/audio/aliswag.mp3',
  'balis-swág': '/audio/balisswag.mp3',
  'baliswág': '/audio/balisswag.mp3',
  'balobálu': '/audio/balobalu.mp3',
  'bálok': '/audio/balok.mp3',
  'baltáng': '/audio/baltang.mp3',
  'alípit': '/audio/alipit.mp3',
  'alipúgpug': '/audio/alipugpug.mp3',
  'ális': '/audio/alis.mp3',
  'balisúng': '/audio/balisung.mp3',
  'balisúngsung': '/audio/balisungsung.mp3',
  'alípup': '/audio/alipup.mp3',
  'fónda': '/audio/fonda.mp3',
  'visíta': '/audio/visita.mp3',
  'oxíhenu': '/audio/oxihenu.mp3',
  'kaballéru': '/audio/kaballero.mp3',
  'señora': '/audio/senora.mp3',
  'kampánia': '/audio/kampania.mp3',
  'sóbra': '/audio/sobra.mp3',
  'larawan': '/audio/larawan.mp3',
  'achára': '/audio/achara.mp3',
  'zaragáte': '/audio/zaragate.mp3',
  'funsión': '/audio/funsion.mp3',
  'zapóte': '/audio/zapote.mp3',
  'facháda': '/audio/fachada.mp3',
  'señorita': '/audio/senorita.mp3',
  'pasíliu': '/audio/pasiliu.mp3',
  'kami': '/audio/kami.mp3',
  'exámin': '/audio/examin.mp3',
  'tulíksa': '/audio/tuliksa.mp3',
  'voluntád': '/audio/voluntad.mp3',
  'gerillia': '/audio/gerillia.mp3',
  'magallanes': '/audio/magallanes.mp3',
  'pallat': '/audio/pallat.mp3',
  'sill': '/audio/sill.mp3',
  'silî': '/audio/sill.mp3',
  'sobrepélliz': '/audio/sobrepelliz.mp3',
  'valle': '/audio/valle.mp3',
  'llóku': '/audio/iloco.mp3',
  'ilóco': '/audio/iloco.mp3',
  'pill': '/audio/pili.mp3',
  'pilì': '/audio/pili.mp3',
  'till': '/audio/tili.mp3',
  'tilî': '/audio/tili.mp3',
  'tañará': '/audio/tanara.mp3',
  'tanarà': '/audio/tanara.mp3',
  'búlldog, buldúg': '/audio/bulldog.mp3',
  'estrélla': '/audio/estrella.mp3',
  'báños': '/audio/banos.mp3',
  'españa': '/audio/espanya.mp3',
  'jalapéño (sp': '/audio/jalapeno.mp3',
  'jwan teñosu': '/audio/jwantenosu.mp3',
  'malakañan': '/audio/malakanan.mp3',
  'niño, niña': '/audio/nino.mp3',
  'niño bonitu': '/audio/ninobonitu.mp3',
  'niño, santu': '/audio/ninosantu.mp3',
  'señor': '/audio/senor.mp3',
  'señoritu': '/audio/senoritu.mp3',
  'ballgat': '/audio/baligat.mp3',
  'balígat': '/audio/baligat.mp3',
  'kollektór': '/audio/kollektor.mp3',
  'kubll': '/audio/kubli.mp3',
  'kublì': '/audio/kubli.mp3',
  'follétu': '/audio/folletu.mp3',
  'préñu': '/audio/preno.mp3',
  'préno': '/audio/preno.mp3',
  'piñáta': '/audio/pinata.mp3',
  'pinátà': '/audio/pinata.mp3',
  'ahénsya de empéños': '/audio/ahensya.mp3',
  'bañabá': '/audio/banaba.mp3',
  'banabà': '/audio/banaba.mp3',
  'báñas': '/audio/banas.mp3',
  'bánas': '/audio/banas.mp3',
  'kompañía, kumpania': '/audio/kompanya.mp3',
  'lagáñas': '/audio/laganas.mp3',
  'lagánas': '/audio/laganas.mp3',
  'áñu': '/audio/anyu.mp3',
  'áño': '/audio/anyu.mp3',
  'abll': '/audio/abli.mp3',
  'ablì': '/audio/abli.mp3',
  'gúll': '/audio/guli.mp3',
  'gúlî': '/audio/guli.mp3',
  // K words girl-voice imitation review approved 2026-12-28 (Google girl voice).
  'kampúl': '/audio/kampul.mp3',
  'kamás': '/audio/kamas.mp3',
  'kamátsilís': '/audio/kamatsilis.mp3',
  'kamatutwánan': '/audio/kamatutwanan.mp3',
  'kamaú': '/audio/kamau.mp3',
  'kambíng': '/audio/kambing.mp3',
  'kámia': '/audio/kamia.mp3',
  'kamiás': '/audio/kamias.mp3',
  'kaministílan': '/audio/kaministilan.mp3',
  'kamuníng': '/audio/kamuning.mp3',
  'kamúting dútung': '/audio/kamutingdutung.mp3',
  'kánâ': '/audio/kana.mp3',
  'kána': '/audio/kana.mp3',
  'kanán': '/audio/kanan.mp3',
  'kanaúl': '/audio/kanaul.mp3',
  'kandulî': '/audio/kanduli.mp3',
  'kandúng': '/audio/kandung.mp3',
  'kandút': '/audio/kandut.mp3',
  'kangkáng': '/audio/kangkang.mp3',
  'kangkúng': '/audio/kangkung.mp3',
  'kánghe': '/audio/kanghe.mp3',
  'kaníni': '/audio/kanini.mp3',
  'kanínu': '/audio/kaninu.mp3',
  'kaníta': '/audio/kanita.mp3',
  'kaníti': '/audio/kaniti.mp3',
  'kanlalámat': '/audio/kanlalamat.mp3',
  'kanláng': '/audio/kanlang.mp3',
  'kanlúng': '/audio/kanlung.mp3',
  'kansúng': '/audio/kansung.mp3',
  'kan-nyán': '/audio/kannyan.mp3',
  'kanyán': '/audio/kannyan.mp3',
  'kantília': '/audio/kantilia.mp3',
  'kanô': '/audio/kano.mp3',
  'kanú': '/audio/kano.mp3',
  'kanwán': '/audio/kanwan.mp3',
  'kanwánan': '/audio/kanwanan.mp3',
  'kùnuárî': '/audio/kunuari.mp3',
  'kanwári': '/audio/kunuari.mp3',
  'kanúgtug': '/audio/kanugtug.mp3',
  'kapakanán': '/audio/kapakanan.mp3',
  'kápad': '/audio/kapad.mp3',
  'kapahamákan': '/audio/kapahamakan.mp3',
  'kapampángan': '/audio/kapampangan.mp3',
  'kapampangan': '/audio/kapampangan.mp3',
  'kapâ mù': '/audio/kapamu.mp3',
  'kapámu': '/audio/kapamu.mp3',
  'kapápakanán': '/audio/kapapakanan.mp3',
  'kápat': '/audio/kapat.mp3',
  'kapiliniá': '/audio/kapilinia.mp3',
  'kapís': '/audio/kapis.mp3',
  'kapisánan': '/audio/kapisanan.mp3',
  'kapupút': '/audio/kapuput.mp3',
  'karampátan': '/audio/karampatan.mp3',
  'kárang': '/audio/karang.mp3',
  'karaníwan': '/audio/karaniwan.mp3',
  'karás': '/audio/karas.mp3',
  'karéla': '/audio/karela.mp3',
  'karí': '/audio/kari.mp3',
  'káringgan.': '/audio/karinggan.mp3',
  'kartília, gartília': '/audio/kartiliagartilia.mp3',
  'kárug': '/audio/karug.mp3',
  'kasà': '/audio/kasa.mp3',
  'kasá': '/audio/kasa.mp3',
  'kampanília': '/audio/kampanilia.mp3',
  'kampapalis.': '/audio/kampapalis.mp3',
  'kampî': '/audio/kampi.mp3',
  // K girl-voice fix 1 approved 2026-12-28 (Google girl voice).
  'kampúng': '/audio/kampung.mp3',
  'cappuccino': '/audio/kappuksinu.mp3',
  'kappuksínu': '/audio/kappuksinu.mp3',
  'karrot': '/audio/karrot.mp3',
  'kapáya': '/audio/kapaya.mp3',
  // K girl-voice fix 2 approved 2026-12-28 (Google girl voice).
  'kapkáp': '/audio/kapkap.mp3',
  // K girl-voice fix 5 approved 2026-12-28 (headword changed kaniás → kanlas).
  'kanlas': '/audio/kanlas.mp3',
  // Multi-headword sample review approved 2026-12-28: Viva! (Sp.) intrj → bi-ba.
  'viva! (sp.) intrj': '/audio/viva.mp3',
  'viva': '/audio/viva.mp3',
  // Multi-headword fix 1 approved 2026-12-28.
  'abúso, abusu': '/audio/abuso.mp3',
  'abuso, abusu': '/audio/abuso.mp3',
  'ákta, áktas': '/audio/akta.mp3',
  'acta, actas': '/audio/akta.mp3',
  'anónima, anónimo': '/audio/anonima.mp3',
  'anónima, anónimu': '/audio/anonima.mp3',
  'agwináldo, emilio famy': '/audio/aguinaldo.mp3',
  'memak/pak': '/audio/memak.mp3',
  'memak/pac': '/audio/memak.mp3',
  'metod/sta': '/audio/metodista.mp3',
  // Multi-headword fix 2 approved 2026-12-28.
  'akwá, ikwá': '/audio/akwa.mp3',
  'acua, icua': '/audio/akwa.mp3',
  'wális (sp.) var': '/audio/walis.mp3',
  'ohales (sp.) var': '/audio/walis.mp3',
  'wális': '/audio/walis.mp3',
  // Multi-headword fix 3 approved 2026-12-28: ábe, abay → ah behh.
  'ábe, abay': '/audio/abe.mp3',
  'abe, abay': '/audio/abe.mp3',
  // Hosted-audio coverage batch 1 approved 2026-12-30 (audio-sample-1,
  // 9 approve / 1 reject). Picks: abàd `abad`, babâ `ba-ba` (long final
  // a; bábâ strong-glottal clip stays separate), elefante `e-le-fan-té`,
  // gadgad `gadgad`, halinghing `ha-ling-hing`, keke `ke-ke`,
  // mabsî `mabsee`, sabà `sa-ba`, tabú `ta-bu`. Strip accents too (same
  // word, no other accent-distinct clip shares the key).
  'abàd': '/audio/abad.mp3',
  'elefante': '/audio/elefante.mp3',
  'gadgad': '/audio/gadgad.mp3',
  'halinghing': '/audio/halinghing.mp3',
  'keke': '/audio/keke.mp3',
  'mabsî': '/audio/mabsi.mp3',
  'sabà': '/audio/saba.mp3',
  'tabú': '/audio/tabu.mp3',
  'babâ': '/audio/baba-long.mp3',
  'abad': '/audio/abad.mp3',
  'mabsi': '/audio/mabsi.mp3',
  'saba': '/audio/saba.mp3',
  'tabu': '/audio/tabu.mp3',
  'baba': '/audio/baba-long.mp3',
  // Hosted-audio coverage batch 1 fix: dadapusa approved 2026-12-30
  // ("make all syllable abrupt punchy") — da-ra-pu-sa!
  'dadapusa': '/audio/dadapusa.mp3',
};

function recordedAudio(spokenText, originalText) {
  const exact = String(originalText || '')
    .normalize('NFC')
    .toLowerCase()
    .trim();
  if (exact && RECORDED_AUDIO[exact]) return RECORDED_AUDIO[exact];
  const key = String(spokenText || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return RECORDED_AUDIO[key] || null;
}

function playRecorded(url, spokenText, ipaText, originalText) {
  if (typeof Audio === 'undefined') return playOnlineTts(spokenText, ipaText, originalText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playOnlineTts(spokenText, ipaText, originalText);
  };
  try {
    const audio = new Audio(url);
    audio.onerror = fallback;
    audio.onstalled = fallback;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(fallback);
    return true;
  } catch {
    return fallback();
  }
}

export function playOnlineTts(text, ipaText, originalText, forceEdited = false) {
  if (typeof Audio === 'undefined' || navigator.onLine === false) return playIpa(ipaText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playIpa(ipaText);
  };
  try {
    const speech = resolveSpeech(text, originalText, forceEdited);
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' +
      encodeURIComponent(speech.lang || 'fil') + '&q=' + encodeURIComponent(speech.text);
    const audio = new Audio(url);
    // Kapampangan speech is fast: shorter vowels sound closer to natural pace.
    try { audio.playbackRate = 1.2; } catch {}
    try { audio.referrerPolicy = 'no-referrer'; } catch {}
    audio.onerror = fallback;
    audio.onstalled = fallback;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(fallback);
    return true;
  } catch {
    return fallback();
  }
}

export function speakWord(spokenText, ipaText, originalText, useIpaOverride = false, originalKey = '', forceEdited = false) {
  const recorded =
    recordedAudio(spokenText, originalText) ||
    (!forceEdited && originalKey ? recordedAudio(spokenText, originalKey) : null);
  // Owner-approved hosted clips always win (reviewed words). The original K
  // key is kept as a fallback when an owner edit changes the displayed word
  // (e.g. kapurit <- kapunt), but a diacritic edit (birá -> birà) updates the
  // sound instead of reusing the old clip.
  if (recorded) return playRecorded(recorded, spokenText, ipaText, originalText);
  // Always use the online voice: local device voices on some systems read
  // Kapampangan spellings with English vowels. Fall back to the IPA synth
  // only when the online voice cannot play.
  const primed = ctx();
  if (primed && primed.state === 'suspended') primed.resume().catch(() => {});
  // A saved/typed IPA override is spoken as written (same path as Test IPA).
  if (useIpaOverride && String(ipaText || '').trim()) return playIpaTest(ipaText);
  return playOnlineTts(spokenText, ipaText, originalText, forceEdited);
}
