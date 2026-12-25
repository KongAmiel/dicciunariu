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
- `k` for `qu` before `e`, `i`: `quing` → `king`.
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
- Vowels without a diacritic are short (no length mark `ː`). An unmarked
  open-syllable `a` is the real short schwa `/ə/` (`animál` → `/ə.ni.ˈmaːl/`,
  `bába` → `/ˈbaː.bə/`, `babâ` → `/bə.ˈbaːʔ/`), **except** an unmarked open
  penultimate `a` before a final acute-stressed syllable, which is long
  `/aː/` (`papák` → `/paː.ˈpaːk/`, `kabúd` → `/kaː.ˈbuːd/`,
  `patakál` → `/pə.taː.ˈkaːl/`). A closed-syllable `a` stays `/a/`
  (`sangguní` → `/saŋ.ɡu.ˈniː/`).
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
