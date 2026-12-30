# Orthography policy

How the dictionary stores spellings, and what the app shows.

## The two layers

1. **Source layer (never rewritten).** `w` (row[3]) is the headword exactly as
   printed, and `d` (row[6]) are the definitions as printed. This is the
   evidence for scholarly citation.
2. **K layer (normalised).** `k` (row[10]) is the K-orthography spelling. The
   app shows it as the main headword for native words, and as "Other spelling"
   only when it differs from the source form.

## K rules

The rules follow the owner's grammar (R79 in the 79-rule list, and the
Pangilinan paper on the orthography dispute):

- `k` for the old `c` before `a`, `o`, `u`: `cauali` → `kauali`, `cu` → `ku`.
- `k` for `qu` before `e`, `i`: `quing` → `king`. **Owner override
  (2026-12-28):** words whose source spelling has `Qu`/`Qui` (proper names,
  places, loans, Latin) keep that spelling — `Aquino`, `Quijote`, `Quiapo`,
  `Quirungut`, `Malaquías`, `Paníqui`, `qua`, `Quadagesima`, `quid pro quo`,
  `Qumran`, `Quo vadis`, `Quran` (do not convert qu → k/qw). Pronunciation:
  `qu` before e/i is /k/ with silent u; elsewhere the u is pronounced/glides
  (`Quran` /ku.ran/, `Qumran` /kum.ran/, `Quo vadis` /kwo.ba.dis/).
- `ce`, `ci` → `se`, `si`: `abecede` → `abesede`.
- Final `o` in a K headword → `u` (owner-confirmed, 2026-12-24): all
  Kapampangan headwords ending in `o` are written with `u`, e.g. `libro` →
  `libru`, `lipúro` → `lipúru`, `bato` → `bátu`. The printed source layer
  keeps its original `o` spelling.
- `ll` is **not** converted automatically.
- `ñ` is **not** converted automatically.

`ñ` has three different values in the sources, so each case needs a person to
decide:

| Value | Example | Handling |
|---|---|---|
| OCR error for `n` | `gañid` → `gánid` | correct the entry |
| old Kapampangan velar nasal | `Capampáñgan` → `Kapampángan` | `ng` |
| Spanish palatal nasal | `señor`, `año`, `niño` | keep the loanword spelling |

## Loanwords and proper nouns

Spanish loanwords and personal or place names keep their source spelling
(`señor`, `año`, `niño`, `Cebu`, `Magallanes`). Do not bulk-convert them.

## W and U

Modern K spelling writes glides before another vowel (owner-confirmed):
`ua` → `wa`, `ui` → `wi`, `iu` → `yu`, `ia` → `ya`. Examples:
`balauis` → `balawis`, `daliáuat` → `dalyáwat`. The printed form is kept in the
source layer, and both spellings remain searchable. A stressed vowel keeps its
vowel letter and diacritic (`banúa`).

## Diacritics

- `á é í ó ú` mark long/stressed vowels.
- Vowels without a diacritic are short (no length mark `ː`). **Owner global
  rule (2026-12-28):** an unmarked `a` is `/a/` everywhere, final or inside
  the word (`larawan` → `/la.ˈra.wan/`, `sóbra` → `/ˈsoː.bra/`), **except** an
  unmarked open penultimate `a` before a final acute-stressed syllable, which
  is long `/aː/` (`papák` → `/paː.ˈpaːk/`, `kabúd` → `/kaː.ˈbuːd/`). Earlier
  per-word schwa overrides confirmed by the owner (`karát`, `kabúg`, `abú`,
  `animál`, `patakál`) remain in `WORD_IPA`.
- **Owner default-stress rule (2026-12-29, default-stress-1 review all 10
  approved):** unaccented multisyllabic headwords get penultimate stress
  (stress mark only, vowel stays short): native `agas` `/ˈa.ɡas/`,
  `aligapgap` `/a.li.ˈɡap.ɡap/`, `alintana` `/a.lin.ˈta.na/`, `larawan`
  `/la.ˈra.wan/`; Spanish loans ending in a vowel, `-n` or `-s` are also
  penultimate (`adobe` `/a.ˈdo.bɛ/`, `alkansya` `/al.ˈkans.ja/`, `arras`
  `/ˈar.ras/`, `señora` `/sɛ.ˈnjo.ra/`, `España` `/ɛs.ˈpa.nja/`); Spanish
  loans ending in another consonant take final stress (`alkohol`
  `/al.ko.ˈhol/`, `abrasador` `/ab.ra.sa.ˈdor/`, `karidad` `/ka.ri.ˈdad/`).
  The 27 unaccented loan words needing final stress are listed in
  `LOAN_FINAL_STRESS` in `src/g2p.js`; accented headwords keep their printed
  stress. Headword corrections (`alangilang` → `ilangílang` in Supabase
  `word_edits`) get the automatic rule from the corrected spelling.
- **Owner 2026-12-30 (sacab):** TTS no longer adds acute accents for default
  stress (acute lengthens vowels); unaccented spelling stays short
  (`sa-kab`). Accents stay only when the spelling has them.
- **TTS respelling (owner rules 2026-12-29):** (superseded 2026-12-30 for
  the acute-accent part) **every
  headword starting with `a`/`A` sounds its first-syllable `a` as `ah`**
  (`agas` → `ah-gas`, `alintana` → `ah-lin-tá-na`, `agresívu` →
  `ah-gre-sí-bu`). Every headword ending in `-te` sounds `tè` (short open e,
  no "ey" glide: `estánte` → `es-tán-tè`, `kórte` → `kór-tè`; 168 headwords;
  owner rule 2026-12-29 from the Batch 3 `estánte` review note “lahat ng
  headword ending sa te ay tè - commit sa lahat”). Owner-approved sample
  respellings are in
  `SPEAK_OVERRIDES` (`alkansya` `al-kán-sya`, `alkohol` `al-ko-hól`,
  `ilangílang` `i-la-ngi-lang`, etc.). **Permanent owner rule:** every
  comment/note on respelling is followed through permanently into the app and
  Supabase `word_edits`, never only into a local review page.
- **Owner global consonant rules (2026-12-28):** `f → p` (native speakers say
  p), `v → b`, `z → s`, `x → ks`, `ch → ts`, `ll → ly` (IPA l + y:
  `kaballéru` → `/ka.bal.ˈjɛː.ru/`), `ñ → ny` (`señora` → `/sɛ.ˈnjo.ra/`,
  `España` → `/ɛs.ˈpa.nja/`).
- **Owner double-g rule (2026-12-29, Batch 8 `tángga` review):** all
  headwords with `gg` always keep the `g` sound isolated from `ŋ` / the
  preceding coda: `tángga` `/ˈtaːŋ.ɡa/`, `lenggwahe` `/lɛŋ.ˈɡwa.hɛ/`,
  `sanggwák` `/saŋ.ˈɡwaːk/`, `tanggwák` `/taŋ.ˈɡwaːk/`, `big-gwás`
  `/biɡ.ˈɡwaːs/`; TTS respelling likewise `táng-ga`, `leng-gwá-he`,
  `sang-gwák`.
- **Owner global vowel-glide rule (2026-12-28):** unstressed `i`/`u` before
  another vowel becomes y/w and joins the preceding consonant (`kampánia` →
  `/kam.ˈpaː.nja/`, `pasíliu` → `/pa.ˈsiː.lju/`, `funsión` → `/pun.ˈsjoːn/`);
  a stressed vowel keeps its letter and diacritic (`banúa` → `/ba.ˈnuː.a/`).
- **Owner diphthong rule (2026-12-30, baiki review "ba ay ki"):** an unstressed
  `i`/`u` after a vowel, followed by a consonant or end, is a diphthong
  off-glide: `báiki` `/ˈbaːj.ki/`, `kaibát` `/kaj.ˈbaːt/`, `laing` `/ˈlajŋ/`;
  TTS `báy-ki`, `kay-bát`. Stressed `í`/`ú` stays a vowel (`aíre` `/a.ˈiː.rɛ/`).
- **Owner u-initial rule (2026-12-30, utút "ooh" precedent + 13-word review):**
  word-initial `u`/`ú` sounds `oo` in TTS (`urán` → `oo-rán`, `úray` → `óo-ray`).
- **Owner Kapampangan phoneme note (2026-12-30, gutgut/gutul):** the global
  closed-syllable `u`→`oo` rule was reverted (it turned `tul` into `tuol`);
  plain `u` stays. `gutgut` uses override `goot-goot`; `gulguria` override
  `gool-gu-rya`.
- **Owner gu→dyu review (2026-12-30):** `bagul`, `bagut`, `baguc-bagucan`:
  `gu` sounds `dyu` (`/ba.ˈdjuːl/`, `/ba.ˈdjuːt/`, `/ba.ˈdjuk.ba.ˈdjuː.kan/`;
  TTS `ba-dyul`, `ba-dyut`, `ba-dyuk-ba-dyú-kan`).
- `â ê î ô û` mark a guttural vowel with a glottal stop.
- `à è ì ò ù` mark a stressed short vowel (no length mark). A word-final
  grave vowel also carries a glottal stop: `maldà` `/mal.ˈdaʔ/`, `mitlà`
  `/mit.ˈlaʔ/`, `salà` `/sə.ˈlaʔ/` vs `salâ` `/sə.ˈlaːʔ/`. A non-final
  grave has no glottal stop: `tàlanan` `/ˈta.lə.nan/`, `abàd` `/ə.ˈbad/`.
- `ğ` is the nasal in `nğ` + vowel.

The printed book marks stress with an underline. The underline rescan proposes
accents, but its suggestions are heavily skewed to `í` and must be checked by a
native speaker before being trusted.

## Why the diacritics matter

One spelling can carry several meanings; the accent marks the stressed vowel
and changes the word:

| Written | Meaning |
|---|---|
| Másakit ku | I am sick |
| Masákit ya | it is difficult |
| Masakít ya | it is painful |

The dictionary keeps the three `masakit` entries separately (difficult, sick,
concern), and search ignores accents so all three are found. The accents are
kept in the display text and in reviewed headwords.

## Alphabet index

The letter index follows the spelling that is displayed (`k` for native words,
`w` for loanwords), not the printed C section. For example `ka` is filed under
K, not C.

## Current status

The owner is the final authority. The current K layer is a working normalisation,
not a final scholarly edition. Disputes still open:

- Whether to retain `c` before `a`, `o`, `u` (Turla's position) or use full K.
- Whether to keep underlines instead of diacritics.
- Whether `w` stays in K spellings.

## Tools

- `scripts/preview-full-k.mjs` previews headword conversions.
- `scripts/apply_review.py` applies review-sheet decisions to the data.
- `scripts/export-csv.mjs` / `scripts/apply-csv.mjs` are the older CSV review
  workflow in the sibling rebuilt project.
