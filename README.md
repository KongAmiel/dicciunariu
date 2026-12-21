# Dicciunariu — Kapampangan Dictionary

A free, offline Kapampangan–English dictionary and word translator. The data
comes from Fr. Venancio Q. Samson, *Kapampangan Dictionary* (Center for
Kapampangan Studies, Holy Angel University, 2011), used with permission.

- Dictionary: `public/data/kapampangan.json` (10,997 entries).
- Spanish side: `public/data/bergano.json` (hidden behind `?mode=spanish`).
- Android app: Capacitor project in `android/`; APK at
  `public/downloads/Dicciunariu-debug.apk`.
- No login, no API keys, no paid service. All lookup and translation logic runs
  in the browser on the bundled data.

## Build and run

```sh
npm ci
npm run dev            # http://localhost:3000
npm run build          # dist/
npm run build:vercel   # dist-vercel/ (Vercel output)
VERCEL_TOKEN=... ./scripts/deploy-vercel.sh   # production, kapampangan.vercel.app
./scripts/build-android.sh debug   # android-build/Dicciunariu-debug.apk
./scripts/build-android.sh release # signed AAB for Google Play
```

Service worker: bump `VERSION` in `public/sw.js` when data or assets change.

## Translator

The translator is at `/translate` and in the header as **Translate**. It has two
modes: **Words** and **Sentences**.

### Word mode

Word mode translates one word or a short phrase of 2 to 5 words.

- Direction switch: English → Kapampangan and Kapampangan → English. The page
  detects the direction when it is obvious, and the visitor can flip it.
- Suggestions appear while typing: Kapampangan headwords and English glosses.
- Every result is a real dictionary entry: headword, part of speech, glosses,
  printed examples inside the glosses, and the entry number.
- Kapampangan input is analysed for affixes: `mag-`, `m-`, `man-`, `ma-`,
  `maka-`, `maki-`, `ka-`, `pa-`, `i-`, `-um-`, `-in-`, `-an`, `-nan`, and
  first-syllable reduplication (`sa-sali` → `sali`). The page shows the
  breakdown, the focus label and the aspect label.
- No match: the page says the word is not in the dictionary, shows the closest
  spellings (edit distance 1–2), and explains the older c/qu spelling.
- A phrase gets a word-by-word table, clearly labelled as a gloss and not a
  sentence translation.

Grammar labels come from the owner's grammar book, chapters 2 (focus),
3 (aspect), 4 (markers and particles) and 5B (fused pronouns). The translator
does not invent a Kapampangan word or a gloss.

### Sentence mode

Sentence mode builds simple sentences in both directions. It uses:

- predicate-first order (grammar book 1.1);
- actor focus and goal focus, with the affix chosen from the checked forms
  (2.2, 2.3);
- aspect, not tense: contemplated, incompleted, completed (3.1–3.4);
- second-position pronouns and particles (4.4);
- `ing`, `ning`, `king` and `i` (4.1);
- the ang, ni and king pronoun sets and the fused forms (5.1–5.3, 5B.2);
- the linker `-ng` / `a` (8.1);
- `atiu` for “be located” (7.2).

Every answer comes with a breakdown (predicate, focus, aspect, particles,
markers) and a **How this translation was built** panel that cites the chapter
for each rule. When a form is missing, the page says so and shows the closest
partial line. It does not guess.

Supported sentence shapes:

- actor focus with an intransitive verb: `Matudtud ya ing anak.` (the dictionary prints `matudtud`, with no separate incompleted form, so the engine uses the neutral form and says so)
- actor focus with an indefinite object: `Mamangan kung nasi.`
- goal focus with a definite object and a pronoun actor: `Binie ne ing libro kaku.`
- location with `atiu`: `Atiu la king bale.`
- movement with `munta` / `minta`: `Munta ku king palengke.`

The translator tests live in `src/translator/tests.js` and run with:

```sh
npm run test:translator
```

The older sentence engine is kept for reference in `legacy/` and is not used
by the app.

## Corrections (owner only)

When signed in as the owner, `/translate` shows a correction form under each
result and a daily-five practice. Corrections stay on the device
(`localStorage`) and can be exported as CSV.

## Orthography

See [ORTHOGRAPHY.md](ORTHOGRAPHY.md) for the K spelling rules, the ñ/ll policy,
and which forms are left exactly as printed.

## Next steps

1. **More sentence shapes.** Add checked goal-focus forms for more verbs, plural
   subjects, negation, questions, time words and clause joining (chapter 8).
2. **Tagalog → Kapampangan.** The dictionary has no reliable Tagalog glosses
   yet, so this needs a reviewed Tagalog index first.
3. **Public open-data export with a licence.** Publish the cleaned dictionary
   data as an open dataset, with the permission of the Center for Kapampangan
   Studies and an explicit licence.

## Credits

Samson, Venancio Q. *Kapampangan Dictionary*. Angeles City: Holy Angel
University Press for the Juan D. Nepomuceno Center for Kapampangan Studies,
Holy Angel University, 2011. ISBN 978-971-0546-07-7.

The text of the dictionary is used with the permission of the Center for
Kapampangan Studies, Holy Angel University.
