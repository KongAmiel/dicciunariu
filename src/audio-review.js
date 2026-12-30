// Owner audio review queue (signed-in admin only).
// Shipped review results + local decisions on this device (localStorage);
// Export CSV copies the current list for review or processing elsewhere.
const KEY = 'dic.audioReview.v1';
// When the owner clicks Clear queue, everything up to that moment (local
// decisions, shipped approved entries and shipped queued entries) is hidden
// on this browser so the Audio review list becomes empty; new review
// decisions after that timestamp show up again.
const CLEARED_KEY = 'dic.audioReviewClearedAt';

// Reviewed words whose hosted audio was approved (shipped with the app, so
// the approved list and counts show on every device). A newer local Reject
// (in-app Reject button or the Audio review list) moves a word back into the
// queue; a local Approve clears that. Keys are queue keys (editKeyFor).
export const AUDIO_REVIEW_APPROVED = {
  "K|campul": { word: "kampúl", ipa: "kam.ˈpuːl", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kampul.mp3' },
  "K|camas": { word: "kamás", ipa: "kaː.ˈmaːs", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamas.mp3' },
  "K|camatsilis": { word: "kamátsilís", ipa: "ka.ˈmaːt.si.ˈliːs", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamatsilis.mp3' },
  "K|camatutuanan": { word: "kamatutwánan", ipa: "ka.ma.tut.ˈwaː.nan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamatutwanan.mp3' },
  "K|camau": { word: "kamaú", ipa: "ka.maː.ˈuː", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamau.mp3' },
  "K|camia": { word: "kámia", ipa: "ˈkaː.mja", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamia.mp3' },
  "K|camias": { word: "kamiás", ipa: "kaː.ˈmjaːs", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamias.mp3' },
  "K|caministilan": { word: "kaministílan", ipa: "ka.mi.nis.ˈtiː.lan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kaministilan.mp3' },
  "K|camuning": { word: "kamuníng", ipa: "ka.mu.ˈniːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamuning.mp3' },
  "K|camuting dutung": { word: "kamúting dútung", ipa: "ka.ˈmuː.tiŋ.ˈduː.tuŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kamutingdutung.mp3' },
  "K|cana": { word: "kánâ", ipa: "ˈkaː.ˈnaːʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kana.mp3' },
  "K|canan": { word: "kanán", ipa: "kaː.ˈnaːn", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanan.mp3' },
  "K|canaul": { word: "kanaúl", ipa: "ka.naː.ˈuːl", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanaul.mp3' },
  "K|candulî": { word: "kandulî", ipa: "kan.du.ˈliːʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanduli.mp3' },
  "K|candung": { word: "kandúng", ipa: "kan.ˈduːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kandung.mp3' },
  "K|cangcang": { word: "kangkáng", ipa: "kaŋ.ˈkaːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kangkang.mp3' },
  "K|cangcung": { word: "kangkúng", ipa: "kaŋ.ˈkuːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kangkung.mp3' },
  "K|canghe": { word: "kánghe", ipa: "ˈkaːŋ.hɛ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanghe.mp3' },
  "K|canini": { word: "kaníni", ipa: "ka.ˈniː.ni", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanini.mp3' },
  "K|caninu": { word: "kanínu", ipa: "ka.ˈniː.nu", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kaninu.mp3' },
  "K|canita": { word: "kaníta", ipa: "ka.ˈniː.ta", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanita.mp3' },
  "K|caniti": { word: "kaníti", ipa: "ka.ˈniː.ti", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kaniti.mp3' },
  "K|canlalamat": { word: "kanlalámat", ipa: "kan.la.ˈlaː.mat", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanlalamat.mp3' },
  "K|canlang": { word: "kanláng", ipa: "kan.ˈlaːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanlang.mp3' },
  "K|canlung": { word: "kanlúng", ipa: "kan.ˈluːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanlung.mp3' },
  "K|cansung": { word: "kansúng", ipa: "kan.ˈsuːŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kansung.mp3' },
  "K|can-nyan": { word: "kan-nyán", ipa: "kann.ˈjaːn", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kannyan.mp3' },
  "K|cantilia": { word: "kantília", ipa: "kan.ˈtiː.lja", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kantilia.mp3' },
  "K|canu": { word: "Kanô", ipa: "ka.ˈnoːʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kano.mp3' },
  "K|canuan": { word: "kanwán", ipa: "kan.ˈwaːn", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanwan.mp3' },
  "K|canuanan": { word: "kanwánan", ipa: "kan.ˈwaː.nan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanwanan.mp3' },
  "K|canuari": { word: "kùnuárî", ipa: "ˈku.ˈnwaː.ˈriːʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kunuari.mp3' },
  "K|canugtug": { word: "kanúgtug", ipa: "ka.ˈnuːɡ.tuɡ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kanugtug.mp3' },
  "K|capacanan": { word: "kapakanán", ipa: "ka.pa.kaː.ˈnaːn", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapakanan.mp3' },
  "K|capad": { word: "kápad", ipa: "ˈkaː.pad", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapad.mp3' },
  "K|capahamacan": { word: "kapahamákan", ipa: "ka.pa.ha.ˈmaː.kan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapahamakan.mp3' },
  "K|capampangan": { word: "Kapampángan", ipa: "ka.pam.ˈpaː.ŋan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapampangan.mp3' },
  "K|capamu": { word: "kapâ mù", ipa: "ka.ˈpaːʔ.ˈmuʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapamu.mp3' },
  "K|capapacanan": { word: "kapápakanán", ipa: "ka.ˈpaː.pa.kaː.ˈnaːn", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapapakanan.mp3' },
  "K|capilinia": { word: "kapiliniá", ipa: "ka.pi.li.ˈnjaː", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapilinia.mp3' },
  "K|capis": { word: "kapís", ipa: "kaː.ˈpiːs", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapis.mp3' },
  "K|ca[pisanan": { word: "kapisánan", ipa: "ka.pi.ˈsaː.nan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapisanan.mp3' },
  "K|capuput": { word: "kapupút", ipa: "ka.pu.ˈpuːt", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kapuput.mp3' },
  "K|carampatan": { word: "karampátan", ipa: "ka.ram.ˈpaː.tan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karampatan.mp3' },
  "K|carang": { word: "kárang", ipa: "ˈkaː.raŋ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karang.mp3' },
  "K|caraniuan": { word: "karaníwan", ipa: "ka.ra.ˈniː.wan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karaniwan.mp3' },
  "K|carat": { word: "karát", ipa: "kə.ˈraːt", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karat.mp3' },
  "K|carela": { word: "karéla", ipa: "ka.ˈrɛː.la", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karela.mp3' },
  "K|cari": { word: "karí", ipa: "kaː.ˈriː", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kari.mp3' },
  "K|caringgan.": { word: "káringgan.", ipa: "ˈkaː.riŋ.ɡan", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karinggan.mp3' },
  "K|cartilia, gartilia": { word: "kartília, gartília", ipa: "kar.ˈtiː.lja.ɡar.ˈtiː.lja", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kartiliagartilia.mp3' },
  "K|carug": { word: "kárug", ipa: "ˈkaː.ruɡ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/karug.mp3' },
  "K|casa": { word: "kasà", ipa: "ka.ˈsaʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kasa.mp3' },
  "K|campanilia": { word: "kampanília", ipa: "kam.pa.ˈniː.lja", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kampanilia.mp3' },
  "K|campapalis.": { word: "kampapalis.", ipa: "kam.pa.pa.lis", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kampapalis.mp3' },
  "K|campî": { word: "kampî", ipa: "kam.ˈpiːʔ", approved_at: '2026-12-28T09:19:00.000Z', audio: '/audio/kampi.mp3' },
  "K|campung": { word: "kampúng", ipa: "kam.ˈpuːŋ", approved_at: '2026-12-28T09:24:31.000Z', audio: '/audio/kampung.mp3' },
  "K|cappuccino": { word: "Kappuksínu", ipa: "kap.puk.ˈsiː.nu", approved_at: '2026-12-28T09:24:31.000Z', audio: '/audio/kappuksinu.mp3' },
  "K|carrot": { word: "karrot", ipa: "kar.rot", approved_at: '2026-12-28T09:24:31.000Z', audio: '/audio/karrot.mp3' },
  "K|capaya": { word: "kapáya", ipa: "ka.ˈpaː.ja", approved_at: '2026-12-28T09:24:31.000Z', audio: '/audio/kapaya.mp3' },
  "K|capcap": { word: "kapkáp", ipa: "kap.ˈkaːp", approved_at: '2026-12-28T09:26:39.000Z', audio: '/audio/kapkap.mp3' },
  // Re-approved in girl-voice fix 3 (2026-12-28): karás, kápat, kambíng, kaniás.
  "K|caras": { word: "karás", ipa: "kaː.ˈraːs", approved_at: '2026-12-28T09:50:57.000Z', audio: '/audio/karas.mp3' },
  "K|capat": { word: "kápat", ipa: "ˈkaː.pat", approved_at: '2026-12-28T09:50:57.000Z', audio: '/audio/kapat.mp3' },
  "K|cambing": { word: "kambíng", ipa: "kam.ˈbiːŋ", approved_at: '2026-12-28T09:50:57.000Z', audio: '/audio/kambing.mp3' },
  // Re-approved in girl-voice fix 4 (2026-12-28, abrupt kan 1.5x): kandút.
  "K|candut": { word: "kandút", ipa: "kan.ˈduːt", approved_at: '2026-12-28T09:57:39.000Z', audio: '/audio/kandut.mp3' },
  // Re-approved in girl-voice fix 5 (2026-12-28, headword changed kaniás → kanlas): kanlas.
  "K|canias": { word: "kanlas", ipa: "kan.las", approved_at: '2026-12-28T10:03:55.000Z', audio: '/audio/kanlas.mp3' },
};

export const AUDIO_REVIEW_QUEUED = {
  // (empty — K|canias kanlas was reviewed/approved in girl-voice fix 5, 2026-12-28)
};

export const AUDIO_REVIEW_RESOLVED = {
  'B|buclat': '2026-12-25T21:30:00.000Z',
  'B|bal-lyan': '2026-12-25T21:30:00.000Z',
  'B|batibut': '2026-12-25T21:30:00.000Z',
  'B|baticobre': '2026-12-25T21:30:00.000Z',
  'B|baticola': '2026-12-25T21:30:00.000Z',
  'B|batic-cuas': '2026-12-25T21:30:00.000Z',
  'B|bingut': '2026-12-25T21:30:00.000Z',
  'B|bio': '2026-12-25T21:30:00.000Z',
  'B|binulû': '2026-12-25T21:30:00.000Z',
  'B|bira': '2026-12-25T21:30:00.000Z',
  'B|biray': '2026-12-25T21:30:00.000Z',
  'B|birador': '2026-12-25T21:30:00.000Z',
  'B|birang': '2026-12-25T21:30:00.000Z',
  'B|bitasâ': '2026-12-25T21:30:00.000Z',
  'B|bugnut': '2026-12-25T21:30:00.000Z',
  'A|alimum': '2026-12-25T21:30:00.000Z',
  'A|alimpuyut': '2026-12-25T21:30:00.000Z',
  'A|alinggatung': '2026-12-25T21:30:00.000Z',
  'A|alingging': '2026-12-25T21:30:00.000Z',
  'A|alinging': '2026-12-25T21:30:00.000Z',
  'A|alinlangan': '2026-12-25T21:30:00.000Z',
  'A|alingongo': '2026-12-25T21:30:00.000Z',
  'A|alipis': '2026-12-25T21:30:00.000Z',
  'A|alipatpat': '2026-12-25T21:30:00.000Z',
  'A|alipsusû': '2026-12-26T02:25:00.000Z',
  'A|alistu': '2026-12-26T02:25:00.000Z',
  'A|alisuag': '2026-12-26T02:25:00.000Z',
  'B|balis-suag': '2026-12-26T02:25:00.000Z',
  'B|balobalo': '2026-12-26T02:25:00.000Z',
  'B|baloc': '2026-12-26T02:25:00.000Z',
  'B|baltang': '2026-12-26T02:25:00.000Z',
  'A|alipit': '2026-12-26T02:25:00.000Z',
  'A|alipugpug': '2026-12-26T02:31:00.000Z',
  'A|alis': '2026-12-26T02:31:00.000Z',
  'B|balisung': '2026-12-26T02:40:00.000Z',
  'B|balisungsung': '2026-12-26T02:36:00.000Z',
  'A|alipup': '2026-12-26T02:38:00.000Z',
  'A|abe, abay': '2026-12-28T10:45:40.000Z',
  // Owner audio review queue (1) 2026-12-30: 13 rejected entries fixed/reviewed.
  'B|bagut': '2026-12-30T02:45:00.000Z',
  'B|bagul': '2026-12-30T02:45:00.000Z',
  'B|baguc-bagucan': '2026-12-30T02:45:00.000Z',
  'B|baiki': '2026-12-30T02:45:00.000Z',
  'U|uran': '2026-12-30T02:45:00.000Z',
  'U|urali': '2026-12-30T02:45:00.000Z',
  'U|uray': '2026-12-30T02:45:00.000Z',
  'U|ukil': '2026-12-30T02:45:00.000Z',
  'U|ukiat': '2026-12-30T02:45:00.000Z',
  'U|uki': '2026-12-30T02:45:00.000Z',
  'U|upung': '2026-12-30T02:45:00.000Z',
  'U|upaya': '2026-12-30T02:45:00.000Z',
  'U|ungüento': '2026-12-30T02:45:00.000Z',
  // multi-headword fix 4 approved 2026-12-28 (aah behh)
  // Audio review queue source double-check 2026-12-30: all 76 reviewed
  // entries (74 approve, 2 corrections) cleared from the local queue.
  'E|eden': '2026-12-30T01:11:50.836Z',
  'E|ecstaciya': '2026-12-30T01:11:50.836Z',
  'E|ecsena': '2026-12-30T01:11:50.836Z',
  'E|ecsema': '2026-12-30T01:11:50.836Z',
  'E|extrenauncion': '2026-12-30T01:11:50.836Z',
  'E|exterior': '2026-12-30T01:11:50.836Z',
  'E|exponente': '2026-12-30T01:11:50.836Z',
  'E|experimento': '2026-12-30T01:11:50.836Z',
  'E|experiencia': '2026-12-30T01:11:50.836Z',
  'E|excomulgacion': '2026-12-30T01:11:50.836Z',
  'E|excelente': '2026-12-30T01:11:50.836Z',
  'E|excelencia': '2026-12-30T01:11:50.836Z',
  'E|examinador': '2026-12-30T01:11:50.836Z',
  'A|alalan': '2026-12-30T01:11:50.836Z',
  'A|alala': '2026-12-30T01:11:50.836Z',
  'A|alai': '2026-12-30T01:11:50.836Z',
  'A|alayan': '2026-12-30T01:11:50.836Z',
  'A|alahas': '2026-12-30T01:11:50.836Z',
  'A|alagas': '2026-12-30T01:11:50.836Z',
  'A|alac-alacan': '2026-12-30T01:11:50.836Z',
  'A|alac': '2026-12-30T01:11:50.836Z',
  'A|alab': '2026-12-30T01:11:50.836Z',
  'A|absolución': '2026-12-30T01:11:50.836Z',
  'A|absic': '2026-12-30T01:11:50.836Z',
  'A|absî': '2026-12-30T01:11:50.836Z',
  'A|absac': '2026-12-30T01:11:50.836Z',
  'A|abrilata': '2026-12-30T01:11:50.836Z',
  'A|abricete': '2026-12-30T01:11:50.836Z',
  'A|abreviación': '2026-12-30T01:11:50.836Z',
  'A|abpang': '2026-12-30T01:11:50.836Z',
  'A|abpa': '2026-12-30T01:11:50.836Z',
  'A|aborciun': '2026-12-30T01:11:50.836Z',
  'A|ablus': '2026-12-30T01:11:50.836Z',
  'A|abluc': '2026-12-30T01:11:50.836Z',
  'A|abll': '2026-12-30T01:11:50.836Z',
  'A|abit': '2026-12-30T01:11:50.836Z',
  'A|abias': '2026-12-30T01:11:50.836Z',
  'A|abiac': '2026-12-30T01:11:50.836Z',
  'A|abel': '2026-12-30T01:11:50.836Z',
  'A|abecede': '2026-12-30T01:11:50.836Z',
  'A|ab-buang': '2026-12-30T01:11:50.836Z',
  'A|ab-blas': '2026-12-30T01:11:50.836Z',
  'A|ab-biung': '2026-12-30T01:11:50.836Z',
  'A|ab-bie': '2026-12-30T01:11:50.836Z',
  'A|ab-biang': '2026-12-30T01:11:50.836Z',
  'A|abat': '2026-12-30T01:11:50.836Z',
  'A|abas': '2026-12-30T01:11:50.836Z',
  'A|abang': '2026-12-30T01:11:50.836Z',
  'A|abala': '2026-12-30T01:11:50.836Z',
  'A|abadesa': '2026-12-30T01:11:50.836Z',
  'A|abad': '2026-12-30T01:11:50.836Z',
  'A|abacus': '2026-12-30T01:11:50.836Z',
  'A|abac': '2026-12-30T01:11:50.836Z',
  'M|minervista': '2026-12-30T01:11:50.836Z',
  'M|minero': '2026-12-30T01:11:50.836Z',
  'M|mindanao': '2026-12-30T01:11:50.836Z',
  'M|minangun': '2026-12-30T01:11:50.836Z',
  'M|minalin': '2026-12-30T01:11:50.836Z',
  'M|mina, prefix': '2026-12-30T01:11:50.836Z',
  'M|miliunariu': '2026-12-30T01:11:50.836Z',
  'M|milímetro': '2026-12-30T01:11:50.836Z',
  'M|milanio': '2026-12-30T01:11:50.836Z',
  'M|milagrosa,so': '2026-12-30T01:11:50.836Z',
  'M|milagro': '2026-12-30T01:11:50.836Z',
  'M|migrante': '2026-12-30T01:11:50.836Z',
  'M|miglalang': '2026-12-30T01:11:50.836Z',
  'M|microscopio': '2026-12-30T01:11:50.836Z',
  'M|mia': '2026-12-30T01:11:50.836Z',
  'M|mezzanine': '2026-12-30T01:11:50.836Z',
  'M|mezzo': '2026-12-30T01:11:50.836Z',
  'M|mexicano': '2026-12-30T01:11:50.836Z',
  'M|meung': '2026-12-30T01:11:50.836Z',
  'M|metung': '2026-12-30T01:11:50.836Z',
  'M|metrus, metro': '2026-12-30T01:11:50.836Z',
  'M|metropolitano': '2026-12-30T01:11:50.836Z',
  'M|método': '2026-12-30T01:11:50.836Z',
};

function readLocal() {
  try {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter(
      (r) => r && r.key && r.decided_at && (r.status === 'rejected' || r.status === 'approved')
    );
  } catch {
    return [];
  }
}

function write(rows) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
  } catch {}
}

function readClearedAt() {
  try {
    return localStorage.getItem(CLEARED_KEY) || '';
  } catch {
    return '';
  }
}

function writeClearedAt(value) {
  try {
    if (value) localStorage.setItem(CLEARED_KEY, value);
    else localStorage.removeItem(CLEARED_KEY);
  } catch {}
}

function effectiveItems() {
  const clearedAt = readClearedAt();
  const local = readLocal();
  const localByKey = new Map();
  for (const r of local) {
    const prev = localByKey.get(r.key);
    if (!prev || String(r.decided_at) >= String(prev.decided_at)) localByKey.set(r.key, r);
  }
  const out = [];
  const staleKeys = new Set();
  const listed = new Set();
  // 0) Decisions at or before Clear queue are hidden on this browser.
  if (clearedAt) {
    for (const r of local) {
      if (String(r.decided_at) < clearedAt) staleKeys.add(r.key);
    }
  }
  // 1) Shipped approved list (a newer local Reject/Approve overrides it).
  for (const [key, a] of Object.entries(AUDIO_REVIEW_APPROVED)) {
    if (clearedAt && String(a.approved_at) < clearedAt) continue;
    listed.add(key);
    const loc = localByKey.get(key);
    if (loc && loc.status === 'rejected' && String(loc.decided_at) > String(a.approved_at)) {
      // A newer local rejection moves a shipped-approved word back to the queue.
      out.push({ ...loc, key, word: loc.word || a.word, ipa: loc.ipa || a.ipa });
    } else {
      // No longer pending: an old local rejection, or a redundant local
      // Approve of a word that is already approved, is removed from storage.
      if (loc) staleKeys.add(key);
      out.push({
        key,
        word: a.word,
        ipa: a.ipa,
        status: 'approved',
        decided_at: a.approved_at,
        approved_at: a.approved_at,
        audio: a.audio || '',
      });
    }
  }
  // 2) Local decisions not covered by the shipped approved list.
  const locals = local
    .filter((r) => !listed.has(r.key) && !(r.key in AUDIO_REVIEW_QUEUED))
    .sort((a, b) => String(b.decided_at).localeCompare(String(a.decided_at)));
  for (const r of locals) {
    if (clearedAt && String(r.decided_at) < clearedAt) {
      staleKeys.add(r.key);
      continue;
    }
    if (r.status === 'rejected') {
      const resolvedAt = AUDIO_REVIEW_RESOLVED[r.key];
      if (resolvedAt && String(resolvedAt) >= String(r.decided_at || '')) {
        staleKeys.add(r.key);
        continue;
      }
    }
    out.push({ ...r });
  }
  // 3) Shipped queued words (need a new review) unless a newer local decision exists.
  for (const [key, q] of Object.entries(AUDIO_REVIEW_QUEUED)) {
    if (key in AUDIO_REVIEW_APPROVED) continue;
    if (clearedAt && String(q.queued_at) < clearedAt) continue;
    const loc = localByKey.get(key);
    if (loc && String(loc.decided_at) > String(q.queued_at)) {
      out.push({ ...loc, key, word: loc.word || q.word, ipa: loc.ipa || q.ipa });
    } else {
      out.push({
        key,
        word: q.word,
        ipa: q.ipa,
        status: 'rejected',
        decided_at: q.queued_at,
        queued: true,
        reason: q.reason || '',
      });
    }
  }
  if (staleKeys.size) {
    // Drop superseded/redundant local decisions from storage so the queue stays clean.
    write(local.filter((r) => !staleKeys.has(r.key)));
  }
  return out;
}

let items = effectiveItems();

function refresh() {
  items = effectiveItems();
  return items;
}

export function audioReviewItems() {
  refresh();
  return items.slice();
}

export function audioReviewFor(key) {
  return items.find((r) => r.key === key) || null;
}

export function setAudioReview(entry) {
  const rec = {
    key: entry.key,
    word: entry.word || entry.key,
    ipa: entry.ipa || '',
    status: entry.status === 'rejected' ? 'rejected' : 'approved',
    decided_at: new Date().toISOString(),
  };
  const local = readLocal().filter((r) => r.key !== rec.key);
  write([rec, ...local]);
  refresh();
  return rec;
}

export function removeAudioReview(key) {
  write(readLocal().filter((r) => r.key !== key));
  refresh();
}

export function clearAudioReview() {
  write([]);
  writeClearedAt(new Date().toISOString());
  refresh();
}

export function audioReviewCsv() {
  const esc = (v) => (/[",\n\r]/.test(String(v)) ? '"' + String(v).replaceAll('"', '""') + '"' : String(v));
  const lines = [['word', 'headword_key', 'ipa', 'status', 'decided_at']];
  for (const r of audioReviewItems()) lines.push([r.word, r.key, r.ipa, r.status, r.decided_at]);
  return lines.map((row) => row.map(esc).join(',')).join('\r\n') + '\r\n';
}
