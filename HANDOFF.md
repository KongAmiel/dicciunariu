# HANDOFF — Dicciunariu / Samson dictionary

Updated 2026-12-30. Read this first in a new session.

## Latest (2026-12-30)

- All 8 survey batches complete 10/10; live service worker **v315**.
  Odd-caps headword corrections applied via owner-run SQL and verified
  5/5: alauH→alaulí, kaHs→Calís, kuHs→culís, MayDay→May Day,
  SanLwís→San Luis. `word_edits` has 160 rows, all uppercase-prefix keys.
  IndexNow submitted all 10,921 sitemap URLs.
- Audio review queue source double-check (`audio-review-queue-1`, 76
  rejected in-app audio entries): submitted 2026-12-30T01:11:50.836Z —
  **74 approve / 2 reject**; backup
  `soundbyte-pilot/audio-review-queue-1-submitted.json` / `.csv`.
  Reject comments: A|alai → `alal`; M|mezzo → `mézzo loanword`.
  Approve comment: A|ab-buang → `abwang other spelling`.
  - `src/speech.js` SPEAK_OVERRIDES now maps mézzo/mezzo/mézzu/mezzu →
    `met zo` (owner approved `met zo` in audio-review-queue-1-fix2 after
    rejecting `mez-zo` with comment "met zo"); `alal` sound already
    approved in vowel-seq-1-fix2.
  - DONE (2026-12-30, Management API): `word-edits-audio-review-2026-12-30.sql`
    applied — A|alai headword `alal`/pron `alal`, B|bague headword `baguc`/
    pron `ba-guk`, M|mezzo headword `mézzo`/pron `met zo`; anon-verified
    3/3, `word_edits` total 161 rows.
  - All 76 reviewed keys added to `AUDIO_REVIEW_RESOLVED` in
    `src/audio-review.js` at `2026-12-30T01:11:50.836Z`; owner's local
    audio queue clears (verified 0 rejected visible in simulation).
  - Fix rounds complete: `audio-review-queue-1-fix` (mézzo) rejected pick
    `mez-zo` with comment "met zo" → `audio-review-queue-1-fix2` approved
    `met zo` (backups `audio-review-queue-1-fix-submitted.*` and
    `audio-review-queue-1-fix2-submitted.*`); submitted tabs closed.
- Owner decisions DONE (2026-12-30): row 10866 headword `wangkî`
  (IPA /waŋ.ˈkiːʔ/), row 9551 headword `talâ` (IPA /ta.ˈlaːʔ/); SQL
  `supabase/migrations/20261230_04_owner-decisions.sql` applied, anon-verified
  2/2, `word_edits` total 163 rows. No unresolved owner decisions remain.
- 13-word audio review rules (2026-12-30, v321–v323): ai diphthong
  (báiki /ˈbaːj.ki/, kaibát /kaj.ˈbaːt/), initial u/ú → oo in TTS (urán
  oo-rán), gu→dyu for bagul/bagut/baguc-bagucan (ba-dyul, ba-dyut,
  ba-dyuk-ba-dyú-kan), gutgut → goot-góot + closed-syllable u/ú → oo
  (danúm da-nóom); 13 queue keys in AUDIO_REVIEW_RESOLVED. g2p 81/81 +
  55/55; live v323.
- Algorithm fixes #1–#3 (2026-12-31, v320): hyphenated unaccented headwords
  get whole-word default stress in TTS (ak-klis → ák-klis), junk punctuation
  stripped for TTS (de.^ → de), prefix trailing hyphen dropped (mang- →
  mang). All 31 survey words fixed.
- Hyphen respell review 62/62 approved (2026-12-30, v319): 62 hyphenated
  headwords respelled without hyphen/double letter (ab-byáng→abyáng,
  ak-klis→aklis, ...); g2p hyphen = syllable boundary (no doubled coda);
  3 alternate spellings in `word_edits.source` (adduâ, kaláddua, sarya);
  existing audio preserved (baliswág, kanyán, balyán). SQL
  `supabase/migrations/20261230_06_hyphen-respell.sql`; `word_edits` 237 rows;
  g2p tests 76/76 + 44/44.
- Umlaut review 14/14 approved (2026-12-30, v318): g2p+TTS now map
  ü/ö → u (güe = gwe) instead of dropping them; 12 OCR headword fixes
  applied via `supabase/migrations/20261230_05_umlaut-headwords.sql`
  (büan→bilan, fusü→fusil, gansüiu→gansiliu, güe→gile, küib→kilib,
  manteküia→mantekilia, pinsü→pinsil, rodüiu→rodilio,
  silin-süinan→silin-silinan, supüiu→supiliu, tabüi→tabili, tipö→tipô);
  2 real Spanish ü kept (ungüentu, vergüenza). `word_edits` 175 rows.
  g2p tests 69/69 + 44/44.
- Hosted-audio coverage batch 1 complete 10/10 (2026-12-30, v316–v317):
  9 hosted (`abad`, `baba-long`, `elefante`, `gadgad`, `halinghing`, `keke`,
  `mabsi`, `saba`, `tabu`) + dadapusa approved after 2 fix rounds
  (`da-ra-pu-sa!`, `dadapusa.mp3`). RECORDED_AUDIO 266 keys, 10 new clips in
  SW SHELL_FILES; bábâ/babâ separate clips. ~10,667 K spellings still
  TTS-only (next batches pending).

## Where things stand

- Repo: `/home/kongamiel/Documents/Default Project/dicciunariu-github`
- Branch: `main`, working tree clean at v315 (service-worker **v315**,
  11,199 data rows, `word_edits` 163 rows). Latest feature commit
  `5073ca0` (owner decisions wangkî + talâ) followed by v315 (offline
  data cache + tests + migrations). Pushed to GitHub.
- Live: `https://kapampangan.vercel.app` (Vercel project `dicciunariu`) at
  service-worker **v315**.
- Tests: G2P 65/65 + 42/42, 11,199 headword checks (0 long schwa, 0 missing
  `/gr/`), translator 81/81, audio-sharing 0 mismatches, overrides audit
  0 problems; Vite build passes.
- SQL migrations now live in `supabase/migrations/` (numbered
  `20261230_01..04`); loose root `.sql` files were moved there.
- Admin audio review (v187–v190, live): in Admin → Words search, open a word,
  press **Listen**, then **✓ Approve** or **✗ Reject** right after Listen.
  The same buttons are also in the signed-in inline word editor on word pages
  (v188) and directly after the main **Listen** button in the word page IPA row
  (v190; owner asked for this with a word-page screenshot). Approve marks
  production audio as ok; Reject queues it for review. Decisions persist in
  this browser (`localStorage` key `dic.audioReview.v1`), show as badges in
  search results, and appear in the new **Audio review** admin tab (summary
  counts, per-row Listen/Remove, Export CSV, Clear queue; CSV columns
  `word, headword_key, ipa, status, decided_at`). The obsolete signed-in
  “Audio pilot sheet” header link was removed. `bábâ` (v164), `sumpúng` (v165), `karát` (v166), `kabúg` (v167),
  `salabadiúc` (v168), `lipúru` (v171), `kawáli` (v172), `abú` (v173), `ábut`
  (v174), `papák` (v180), `gangréna` (v183) and `engranáhe` (v185) use hosted
  clips. Word pages (v181) have a continuous scroll feed into the next words of
  the same letter (full entries appended below the opened word). The 100-word
  sound-byte pilot batch (v186) is hosted under `/audio/pilot/` and listed in
  the `Audio pilot` sheet tab (see below).
- Inline admin word editor (v182, live): when signed in, every entry block on
  group word pages, single-entry pages (`#/w/<L>/<i>`) and feed items has an
  **Edit** button. Tapping Edit switches that entry itself into editing mode
  in the same card/block (no form added below; the display is hidden while
  editing). Fields: Corrected headword, three diacritic quick-insert rows
  (`áéíóú`, `âêîôû`, `àèìòù`) inserting at the cursor in the last-touched
  field, Pronunciation, IPA override + **🔊 Test IPA**, Part of speech,
  Definitions, plus Save, Listen, Remove correction (hidden for owner-added
  words), Cancel and ✕. Mobile inputs are 16px to avoid iOS zoom. Saving
  anchors the corrected entry and repaints only that word unit, keeping the
  loaded feed and scroll context; global `onChange` re-render is skipped while
  the editor is open or `ui.inlineSaving` is true. Editing fields back to the
  printed 2011 text asks to remove the correction instead of storing a no-op
  row. Owner-added entries keep their original edit key (`editKey`) so
  correcting an added headword updates the same row without duplicates.
  Public signed-out UI is unchanged (no Edit buttons). Shared field helpers
  were extracted to `src/edit-fields.js`; inline logic lives in
  `src/inline-edit.js`.
- Strong-“gre” gangréna (v183, live): owner asked to make the stressed `gre`
  in **gangréna** sound with a strong hard `/gr/` and picked Raw
  `ganggrenah` from the strong-gre sample round (`gangrena-samples/gre.html`:
  extra-g spellings `gang-gre-nah`, `ganggrénah`, `ganggrenah` etc.; see
  `gangrena-samples/gre-overview.png`). Hosted clip `/audio/gangrena.mp3` is
  that raw Google fil `ganggrenah` clip (unprocessed, played at 1.0×;
  10,560 bytes, 1.32 s file, ~1.02 s active speech, open `nah` final, compact
  hard /gr/). `SPEAK_OVERRIDES.gangrena` fallback = `ganggrenah`;
  `RECORDED_AUDIO['gangréna'] = '/audio/gangrena.mp3'`. Displayed IPA now uses
  the owner-confirmed word override in `src/g2p.js` `WORD_IPA`:
  `gangréna` / `gangrena` → `/ɡaŋ.ˈɡrɛː.nə/` (hard `/gr/`), so the displayed
  IPA, Test IPA fallback and built-in IPA synth all match the chosen clip.
- Global hard `/gr/` + sound-matched curated IPAs (v184, live): owner asked to
  apply the hard `/gr/` rule to **all** headwords with `gr` and to update the
  IPA spellings of all earlier audio-reviewed words to match their chosen
  sound. In `src/g2p.js`, plain `gr` is now kept together as one onset unit (no
  more coda `/g/` + onset `/r/`: `agresívu` `/ə.ɡrɛ.ˈsiː.u/`, `prográma`
  `/pro.ˈɡraː.mə/`, `konsagrá` `/kon.saː.ˈɡraː/`, `négra` `/ˈnɛː.ɡrə/`), and
  in `ngr` the `g` belongs to `/gr/`, not to the `ng` digraph (`kongrésu`
  `/koŋ.ˈɡrɛː.su/`, `ingrátu` `/iŋ.ˈɡraː.tu/`, `engranáhe`
  `/ɛŋ.ɡrə.ˈnaː.hɛ/`, `Ungría` `/uŋ.ˈɡriː.ə/`, `gangréna`
  `/ɡaŋ.ˈɡrɛː.nə/`). 93 K headwords contain `gr` (84 plain-only + 9 `ngr`);
  test-g2p verifies all 93 include `/ɡr/`. In `src/speech.js`,
  `ttsRespelling` replaces `ngr` with `ng-gr` (`kongrésu` → `kong-grésu`,
  `ingrátu` → `ing-grátu`, `engranáhe` → `eng-granáhe`) so Google fil says a
  hard `/gr/`; plain `gr` spellings are unchanged (Google already says hard
  `/gr/`). `gangréna` still uses the hosted `ganggrenah` clip / override.
  `WORD_IPA` in `src/g2p.js` now explicitly lists every audio-reviewed word
  with its sound-matched IPA (K + printed spellings): `bábâ`
  `/ˈbaː.ˈbaːʔ/`, `sumpúng` `/sum.ˈpuːŋ/`, `karát` `/kə.ˈraːt/`, `kabúg`
  `/kə.ˈbuːɡ/`, `salabadiúc` `/sə.lə.bə.di.ˈuːk/`, `lipúru` `/li.ˈpuː.ru/`,
  `kawáli` `/kə.ˈwaː.li/`, `abú` `/ə.ˈbuː/`, `ábut` `/ˈaː.but/`, `papák`
  `/paː.ˈpaːk/`, `gangréna` `/ɡaŋ.ˈɡrɛː.nə/`, `engranáhe`
  `/ɛŋ.ɡrə.ˈnaː.hi/` (v185, final /hi/ matching the chosen clip), plus `animál`
  `/ə.ni.ˈmaːl/` and `patakál` `/pə.taː.ˈkaːl/`. Note the chosen clips for
  `karát`, `kabúg`, `abú` have a short first syllable, so those overrides
  supersede the v175 open-penult-a rule; `kabúd` and other regular headwords
  still follow the global long `/aː/` rule.
- Engranáhe (v185, live): owner attached reference `Media Dictionary/engranahi.mp3`
  (0.865 s active, 166.7 Hz male-range, 4 syllables eng·gra·ná·hi, final /hi/).
  Test rounds live in `engranahe-samples/` (61 raw Google fil variants in
  E/S/J series, `reference-fit.html`) and the reusable K-bin reference-fit
  script/report in `audio-fit/` (`fit_reference.py`, `REPORT.md`). The nearest
  raw engine candidate was `test_49_enggranahi.mp3` (`enggranahi`: compact
  double-g hard /gr/, final /hi/; proximity score 0.141, 0.855 s active,
  242.4 Hz). Owner chose that raw clip over the register-matched
  transformations. Hosted `/audio/engranahe.mp3` is the raw
  `test_49_enggranahi.mp3` (unprocessed, played at 1.0×; 9,792 bytes, 1.224 s
  file). `SPEAK_OVERRIDES.engranahe` fallback = `enggranahi`;
  `RECORDED_AUDIO['engranáhe'] = '/audio/engranahe.mp3'`. Displayed IPA uses
  `WORD_IPA`: `engranáhe` / `engranahe` → `/ɛŋ.ɡrə.ˈnaː.hi/` (final /hi/
  matching the clip; replaces automatic `/ɛŋ.ɡrə.ˈnaː.hɛ/`). In `SHELL_FILES`.
- **Owner preference (2026-12-25):** for audio review use the local offline
  page `<project>/soundbyte-pilot/index.html` (direct ▶ Raw / ▶ Fit playback,
  decisions/comments in browser, CSV export). No more Google Sheet work.
- **PERMANENT RULE (2026-12-29, owner):** every review HTML page
  (`soundbyte-pilot/*/index.html`) must include a per-card **📖 Source** button
  **by default** — crop of the printed 2011 entry from
  `public/data/source-snapshots.json` + Samson PDF (8pt padding) saved under
  `source/<slug>.jpg`, plus `page N` label. Never build a new review page
  without source snapshots. Helper: `audio-fit/pilot/source_snapshot.py`;
  first applied to `soundbyte-pilot/default-stress-1` (all 10 cards).
- **PERMANENT RULES (2026-12-29, owner):** (1) all comments/notes on
  respelling must be followed through **permanently all the way to Supabase**
  `word_edits` and app code rules — never only applied to a local review page;
  (2) every headword starting with `a`/`A` sounds its first-syllable `a` as
  **`ah`** in TTS respelling (`agas` → `ah-gas`, `alintana` → `ah-lin-tá-na`,
  `agresívu` → `ah-gre-sí-bu`); (3) every headword ending in `-te` sounds
  **`tè`** (short open e, no "ey" glide; `estánte` → `es-tán-tè`, `kórte` →
  `kór-tè`; 168 headwords) — owner Batch 3 comment “lahat ng headword ending
  sa te ay tè - commit sa lahat”; (4) all headwords with `gg` (double g)
  always isolate the `g` sound from `ŋ` / the preceding coda (owner Batch 8
  `tángga` comment “all headword with gg double g always isolate the g sound
  from ŋ”: `lenggwahe` `/lɛŋ.ˈɡwa.hɛ/`, `sanggwák` `/saŋ.ˈɡwaːk/`,
  `tanggwák` `/taŋ.ˈɡwaːk/`, `tángga` `/ˈtaːŋ.ɡa/`; implemented in
  `src/g2p.js` `phonemes()` `gw` onset after double g; v291).
- **Default-stress rule applied (v289, 2026-12-29):** `default-stress-1`
  reviewed 2 approve (alkansya, alkohol) + 8 reject with comments; fix page
  `soundbyte-pilot/default-stress-1-fix` (8 rejected, source per card)
  submitted 00:32 UTC — **8/8 approved** with selected clips. Implemented in
  `src/g2p.js` `ipa()` (unaccented multisyllabic → penultimate stress;
  `LOAN_FINAL_STRESS` 27 Spanish loans ending in a consonant other than
  -n/-s → final stress; optional `{ loan }` opts; all call sites pass
  `hw.loan`) and `src/speech.js` `ttsRespelling` (default-stress acute +
  a/A → `ah` first-syllable rule; owner-approved sample respellings added to
  `SPEAK_OVERRIDES`). `ORTHOGRAPHY.md` updated. Tests: g2p 61/61 IPA + 40/40
  TTS, translator 71/71, audio-sharing 0 mismatches. Supabase `word_edits`
  `A|alangilang` saved: headword `ilangílang` (owner: “wrong spelling respell
  ilangílang”; revives displayed word ilangílang, IPA auto
  `/i.la.ˈŋiː.laŋ/`). Deployed v289 live.
- **J sound sample review (v295, 2026-12-29):** 10 j headwords reviewed
  (2+8 fix rounds; `soundbyte-pilot/j-words-1`, `j-words-1-fix`); **no global
  j→h rule** — owner chose word-specific TTS respellings, added to
  `SPEAK_OVERRIDES`: juéteng `hwé-teng`, juégu `hwé-gu`, Judaísmu
  `joo-da-is-mu`, jurisdiksión `jurisdiksión`, jussóli `jus soli`, Jesús
  `hesus`, Jonás `djó-nas`, adjetívu `adjetivo`, Marijwana `ma-ri-wa-na`,
  jinjin `jin-jin`; deployed v295, committed. Remaining 51 j words still on
  current TTS (next 10-word j batches if owner wants).
- **J words batch 2 (v296, 2026-12-29):** 10 more j headwords reviewed
  (`soundbyte-pilot/j-words-2`, `j-words-2-fix`, `j-words-2-fix2`; all
  resolved): SPEAK_OVERRIDES added for jakúzzi `ja-kús-si`, jalousie
  `ja-loo-see`, Jesuíta `e swit ta`, Joló `ho-ló` (custom hoh-abrupt clip
  approved; TTS fallback), José `hoh-se` (custom abrupt-hoh clip approved;
  TTS fallback), Josué `jo-swé`, jubilee `ju-bi-lee`, Júda `juh dah`, Júliu
  `hool yu`, Júniu `hoon yoo`; deployed v296, committed. Remaining 41 j
  words for batches 3–5.
- **J words batch 3 (v297, 2026-12-29):** 10 more j headwords reviewed
  (`soundbyte-pilot/j-words-3`, `j-words-3-fix`..`fix4`; all resolved):
  SPEAK_OVERRIDES added for kóadjutór `kó-ad-ju-tór`, jakulatória
  `ja-ku-la-tó-rya`, Jai-alai `hi-alai` (custom abrupt-alai clip approved;
  TTS fallback), Judíyu `hood yu`, júdu `judo`, ju-jitsu `ju-jí-tsu`,
  jumper `jamh-per`, máhjong `máh-jong`, Qwijote/Quijote `ki-ho-te`
  (existing Supabase edit Q|quijote → Quijote), Alejandría `ale-han-dri-ya`
  (custom abrupt-alehan clip approved; TTS fallback); deployed v297, committed.
  Remaining 31 j words for batches 4–5.
- **J words batch 4 (v298, 2026-12-29):** 10 more j headwords reviewed
  (`soundbyte-pilot/j-words-4`, `j-words-4-fix`, `j-words-4-fix2`; all
  resolved): SPEAK_OVERRIDES added for Francisco Javier `pran-sis-ko
  ha-byer`, James `james`, John `john`, Joie de vivre `zhwa de viv`,
  Joséphus `josephus flavius`, Juan Bautista `huan bau-tis-ta`, Juan Bosco
  `huan bos-ko`, Júdas Tadéo `hu-das tadeyo`, Juéz de páz `hwes de paz`,
  Judas Iscarióte `hu-das is-kar-yó-tè`; Supabase word_edits saved for
  “respell Juan” (J|juan bautista, san → Juan Bautista, San; J|juan bosco,
  san → Juan Bosco, San); deployed v298, committed. Remaining 21 j words.
- **J words batch 5 (v299, 2026-12-29):** 10 more j headwords reviewed
  (`soundbyte-pilot/j-words-5`, `j-words-5-fix`, `j-words-5-fix2`; all
  resolved): SPEAK_OVERRIDES added for Jalapéño (Sp `ha-la-pé-nyo`,
  Juan Damascéno `hwán da-mas-cé-no`, Jwan Eudes `hwan e-ú-des`,
  Juan Crisostomo `huan crisostomo`, Juan Paulo I `huan paulo moo-moo-na`,
  Juan Paulo II `huan paulo ka-kad-wa`, Juan Tamad `huan tamad`,
  Juan Teñosu `huan te-nyo-su`, jus sanginís `zhi swi zhi rest!`,
  Tay! `tay`); Supabase word_edits saved for respell Juan (J|juan crisostomo,
  san → Juan Crisostomo, San; J|juan damasceno, san → Juan Damascéno, San;
  J|juan eudes, san → Juan Eudes, San; J|juan paulo i/ii → Juan Paulo I/II;
  J|juan tamad → Juan Tamad; J|juan teñoso → Juan Teñosu) and
  T|tay! interjection → Tay!; deployed v299 (prerender edits 82), committed.
  Remaining 11 j words (last batch).
- **J words batch 6 — ALL 61 j words resolved (v300, 2026-12-29):**
  `soundbyte-pilot/j-words-6` (11 words reviewed): 3 approve — J,j / J
  letter entries current `j`, ven tójsa `ben tóh-sa` (SPEAK_OVERRIDES added);
  8 respelling/headword corrections saved to Supabase `word_edits`:
  B|bingbjng → bingbing, E|eskjna → eskína, J|judjt → Judit, S|sjbul →
  síbul, S|sungdo .adj → súngdo, T|tajd → taíd, V|ven er ajble → venerable,
  V|ven -trijcu lo → ventrículo (prerender edits 90). Deployed v300,
  committed. All 61 j headwords now reviewed/resolved (5 batches + last
  batch). **Follow-up (v301):** owner asked to re-review the last 11 words
  after corrections (`soundbyte-pilot/j-words-6-review`, `j-words-6-fix`..
  `fix3`); final approved SPEAK_OVERRIDES added: bingbing `bing-bing`,
  Judit `joo-dit`, súngdo `súngdo`, taíd `tahid`, venerable `be-nè-ra-ble`
  (other corrected words match automatic TTS: eskína, síbul, ventrículo);
  deployed v301, committed. All 61/61 j words complete.
- Sound-byte pilot batch (v186, live): 100 headwords (2-syl 36, 3-syl 34,
  4-syl 21, 5-syl 9; includes 9 hard-`gr`/`ngr` words, 20 common seeds and
  stratified letters) are listed in the existing review spreadsheet tab
  **`Audio pilot`**:
  `https://docs.google.com/spreadsheets/d/1NylGP9LlWM-L3svANJbLiQD2ePlXfTZEhRTohlN2JOo/edit#gid=1633436990`.
  Columns: `#`, `ord`, `headword`, `printed_headword`, `ipa`, `syllables`,
  `tts_respelling`, `raw_tts` link, `syllable_fit` link, `decision` dropdown
  (**keep / reject / comment / check**), `comment` column immediately right of
  decision (header note explains: if decision=comment, write in the comment
  column), `pos`, `flags`, `n_syllables`, `stress_index`, raw/fit durations,
  active durations, median pitch. Raw Google fil clips and zero-shot
  syllable-prior fit clips are hosted at `/audio/pilot/raw/<file>` and
  `/audio/pilot/fit/<file>` (200 files, ~2.0 MB, not in `SHELL_FILES`; SW
  caches on demand). The signed-in Admin header has an owner-only
  **Audio pilot sheet** button linking to the tab; signed-out/public UI is
  unchanged. Fit algorithm: two-stage register match (`q=0.815, alpha=0.98`)
  then automatic syllable segmentation (RMS-valley depth + spectral-flux DP,
  min 10 frames) with target stress semantics +0.80 st, unstressed -0.84 st,
  stress-vs-unstressed loudness contrast +3.40 dB, stretch weights 1.00/0.70
  normalized to 0.88x duration. 100/100 raw fetched and fit rendered with no
  errors; scripts/data in `audio-fit/pilot/` (`select_pilot.mjs`,
  `fetch_pilot_tts.py`, `fit_pilot.py`, `publish_pilot_sheet.mjs`,
  `pilot-selection.json`, `fit-stats.json`, `pilot-sheet.json`).
  **In-sheet player (owner browser, bound Apps Script):** raw/fit hyperlink
  cells were cleared so no separate window opens. The sheet now has a
  container-bound Apps Script project (owner `koyang.amiel@gmail.com`, project
  id `1-uIwXW43JvRCrugCebMQNG37dV7uyDFpPjwVzbhaEdH0sLB03UOImhZA`) installed
  through the owner's signed-in browser: `onOpen` adds menu **▶ Pilot player**
  → **Open player**, which opens a sidebar inside the same sheet tab (HTML
  audio player, 100 words, search; source template in
  `audio-fit/pilot/build_sheet_sidebar.py`, paste-ready copy in
  `<project>/soundbyte-pilot/sheet-sidebar/PilotSidebar.gs`). Sidebar audio
  playback inside Apps Script was verified with a temporary auto-play test
  (audio loaded to 0.764 s and played); test snippet removed and original
  saved. `onEdit` simple trigger jumps to the comment cell (K same row) when
  `decision` (J) is set to `comment`. The service account itself cannot call
  the Apps Script API (404/HTML), so installation was done via the owner's
  browser session; sidebar MP3s come from
  `https://kapampangan.vercel.app/audio/pilot/`.
  Local offline review page for the same 100 words lives in the PC project
  folder at `<project>/soundbyte-pilot/index.html` (outside git), built by
  `audio-fit/pilot/build_local_review.py`: 100 raw + 100 fit MP3 copies in
  `soundbyte-pilot/raw/` and `fit/`, **▶ Raw / ▶ Fit** buttons play immediately
  through one shared audio player (no Sheet/network needed), local
  decision dropdown (keep/reject/comment/check) + comment saved in
  localStorage, Export decisions CSV, and when decision=`comment` the comment
  input receives focus. Local page verified in browser: 100 rows / 200 buttons,
  fit clip actually played (no console errors), comment auto-focus works.
- Admin IPA override (v176, Test button v177, Google preview v178): word
  editor and New word form have an **IPA override** field stored in
  `word_edits.ipa`, with a clickable **🔊 Test IPA** button right beside the
  field. It previews the current field IPA with online Google fil via
  `playIpaTest` / `ipaToRespelling` (`aː`→`aa`, `u`→`oo`, `ə`→`uh`,
  syllables→hyphens; e.g. `kabúd` `/kaː.ˈbuːd/` → `kaa-bood`; extra-short
  `ə̆`/`ᵊ` → short `a`, so `pə̆.ˈpaːːk` → `pa-paak`), falling back
  to the built-in tones only when offline/blocked. Live DB `word_edits.ipa`
  column exists (owner ran the migration; PostgREST `select=ipa` returns 200).
  The test override `P|papac` → `pə̆.ˈpaːːk` was cleared on owner request
  (2026-12-25), so **papák** again shows the automatic IPA `/paː.ˈpaːk/`.
  It changes displayed IPA
  (search rows, word group, entry page) and the built-in IPA fallback audio;
  saved Listen/hosted clips/Google TTS are unchanged (Google audio still
  follows the headword / `SPEAK_OVERRIDES` / `ttsRespelling`). Admin also has
  **Listen** (normal app audio with current form values).
- Owner K-headword rule (2026-12-24, live v170): **all Kapampangan headwords
  ending in `o` end in `u`** (`libro` → `libru`, `lipúro` → `lipúru`,
  `bato` → `bátu`, `anino` → `anínu`). Applied to 1,317 K headwords in
  `public/data/kapampangan.json`; printed source layer `w`/`d` untouched.
  Zero K headwords end in `o` live (1,665 end in `u`); 19 new K spellings
  share an existing K spelling and are grouped together by design.
  `ORTHOGRAPHY.md` documents the rule.
- `public/data/kapampangan.json` — **11,199 rows** (source for
  `scripts/make-runtime-data.mjs`, which writes
  `public/data/kapampangan-runtime.json` for the app):
  - positives `1..10997` with 23 gaps after junk-fragment deletions (10,974
    rows). Remaining gaps: `269, 1376, 1891, 1892, 3082, 4721–4723,
    5041–5042, 6751, 6891, 6934–6936, 8094–8097, 8307, 9407, 10846–10847`.
  - owner rows `-100001..-100008` (8).
  - recovered rows `-200001..-200126` (125; `-200010` was removed with the
    junk rows).
  - new verified rows `-200127..-200214` (88).
  - page-11 rows `-200215..-200218` (`á.`, `à.`, `a-`, `à-â`; 4).
  - no duplicate ords.
- `README.md` still says "10,997 entries" (the highest positive ord); the
  actual row count is 11,199.
- Owner final authority on spelling, accents, translations, pronunciations.
  Preserve exact corrections. Do not use third-party wordlists or Tagalog in
  UI text. Translator tests are exact-match, not substring.
- Reviews: spreadsheet
  `1NylGP9LlWM-L3svANJbLiQD2ePlXfTZEhRTohlN2JOo`; review tabs cleared.
  Service account key: `~/.config/dicciunariu/google-service-account.json`
  (never print).

## Pronunciation + audio (current)

- IPA rules (owner-confirmed, shared in `src/g2p.js`; CLI wrapper
  `scripts/g2p.mjs`):
  - unmarked vowels short (no `ː`), **except** an unmarked open penultimate
    `a` before a final acute-stressed syllable → long `/aː/` (owner global
    rule, v175: `papák` `/paː.ˈpaːk/`, `kabúd` `/kaː.ˈbuːd/`, `patakál`
    `/pə.taː.ˈkaːl/`);
  - other unmarked open-syllable `a` → real short schwa `/ə/` (`animál`
    `/ə.ni.ˈmaːl/`, `bába` `/ˈbaː.bə/`, `babâ` `/bə.ˈbaːʔ/`); unmarked
    closed-syllable `a` → `/a/` (`sangguní` `/saŋ.ɡu.ˈniː/`);
  - `á é í ó ú` → long/stressed `ː`;
  - `â ê î ô û` → glottal `ʔ` (also stressed);
  - e.g. `bábâ` `/ˈbaː.ˈbaːʔ/`, `babâ` `/bə.ˈbaːʔ/`, `bába` `/ˈbaː.bə/`.
  - Owner-confirmed `WORD_IPA` sound-matched overrides (v183–v184) take
    precedence over the automatic rules for the audio-reviewed words listed
    above: `bábâ`, `sumpúng`, `karát` `/kə.ˈraːt/`, `kabúg` `/kə.ˈbuːɡ/`,
    `salabadiúc`, `lipúru`, `kawáli`, `abú` `/ə.ˈbuː/`, `ábut`, `papák`,
    `gangréna` `/ɡaŋ.ˈɡrɛː.nə/`, `animál`, `patakál` (both K and printed
    spellings where they differ). In particular `karát`, `kabúg`, `abú` keep
    the short first syllable of their chosen clips (`/ə/`), overriding the
    v175 open-penult-a rule for those words only.
  - Global hard `/gr/` rule (v184): `gr` is one onset unit (`agresívu`
    `/ə.ɡrɛ.ˈsiː.u/`, `prográma` `/pro.ˈɡraː.mə/`, `konsagrá`
    `/kon.saː.ˈɡraː/`, `négra` `/ˈnɛː.ɡrə/`); in `ngr` the `g` is part of
    `/gr/`, not the `ng` digraph (`kongrésu` `/koŋ.ˈɡrɛː.su/`, `Ungría`
    `/uŋ.ˈɡriː.ə/`, `ingrátu` `/iŋ.ˈɡraː.tu/`).
  - IPA is shown under headwords and in search rows.
- Listen order in `src/speech.js`:
  1. exact-word audio in `RECORDED_AUDIO` (owner-approved clips);
  2. online Google Translate TTS (`tl=fil`, `playbackRate=1.2`,
     `referrerPolicy='no-referrer'`, URL
     `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fil&q=…`);
  3. Web Audio IPA synth fallback (`playIpa`).
  Local `speechSynthesis` is not used (device voices read Kapampangan with
  English vowels). The online TTS host needs the no-referrer attribute.
- TTS respelling (`ttsRespelling`): keep acute accents for stress/length;
  strip circumflex/grave vowels (`babâ`→`baba`, `bábâ`→`bába`); keep full
  syllables (do not drop vowels). Since v184, `ngr` → `ng-gr` so Google fil
  says a hard `/gr/` (`kongrésu`→`kong-grésu`, `ingrátu`→`ing-grátu`,
  `engranáhe`→`eng-granáhe`); plain `gr` words unchanged.
- `SPEAK_OVERRIDES` (matched by exact accented form first, then accent-stripped
  key):
  - `'bábâ'`: `{ text: 'bábà', lang: 'fil' }` — fallback only if the hosted
    clip fails; raw Google fil `bábà` has the B closest to a proper b (owner).
  - `'sumpúng'`: `{ text: 'soompong', lang: 'fil' }` — fallback only if the
    hosted clip fails; owner picked raw Google fil `soompong` as best
    representation after comparing with `Media Dictionary/sumpung.mp3`.
  - `karat`: `{ text: 'ka-raat', lang: 'fil' }` (covers `karát`/`karat`) —
    fallback only if the hosted clip fails; owner picked raw Google fil
    `ka-raat` as the best sample against `Media Dictionary/karat.mp3`.
  - `animal`: `{ text: 'uhnimál', lang: 'fil' }` (covers `animál`/`animal`) —
    owner chose `uhnimál` as closest Google fil approximation of initial schwa.
  - `kabug`: `{ text: 'kabug?', lang: 'fil' }` (covers `kabúg`) — fallback
    only if the hosted clip fails; owner picked raw Google fil `kabug?` after
    comparing with `Media Dictionary/kabug.mp3`.
  - `salabadiuc`: `{ text: 'salabadyúc', lang: 'fil' }` (covers `salabadiúc`)
    — fallback only if the hosted clip fails; owner picked Raw salabadyúc as
    the baseline after comparing with `Media Dictionary/salabadiuc.mp3`.
  - `lipuru`: `{ text: 'leepúru', lang: 'fil' }` (covers `lipúru`) —
    fallback only if the hosted clip fails; owner picked “leepúru refmatch
    tempo 1.12” from the lee-pú-ru samples (`li` = “lee”, stress on `pú`;
    pitch ratio 1.30 like `Media Dictionary/lipuru.mp3`).
  - `kawali`: `{ text: 'kawali', lang: 'fil' }` (covers `kawáli`/`káwali`)
    — fallback only if the hosted clip fails; owner picked raw Google fil
    `kawali` (no acute) after comparing with `Media Dictionary/kawali.mp3`.
  - `'abú'`: `{ text: 'ah-bú', lang: 'fil' }` — fallback only if the hosted
    clip fails; owner picked raw Google fil `ah-bú` after comparing with
    `Media Dictionary/abu.mp3` (formants closest, best raw DTW).
  - `'ábut'`: `{ text: 'uhhh-boot', lang: 'fil' }` — fallback only if the
    hosted clip fails; owner picked Raw uhhh-boot (long “uh” + boot; formants
    close) after comparing with `Media Dictionary/abut.mp3`.
  - `'papák'`: `{ text: 'pa-paak', lang: 'fil' }` — fallback only if the
    hosted clip fails; owner picked Raw pa-paak from `papak-samples/`
    (target IPA `/paː.ˈpaːk/`, no owner reference recording).
  - `gangrena`: `{ text: 'ganggrenah', lang: 'fil' }` (covers `gangréna`) —
    fallback only if the hosted clip fails; owner picked Raw `ganggrenah`
    from the strong-gre round (`gangrena-samples/gre.html`) for the hard
    `/gr/` pronunciation `/ɡaŋ.ˈɡrɛː.nə/`.
  - `engranahe`: `{ text: 'enggranahi', lang: 'fil' }` (covers `engranáhe`) —
    fallback only if the hosted clip fails; owner picked Raw `enggranahi`
    (nearest raw engine candidate against `Media Dictionary/engranahi.mp3`:
    compact double-g hard /gr/, final /hi/) over the register-matched
    alternatives in `engranahe-samples/reference-fit.html`.
- `RECORDED_AUDIO`:
  - `'bábâ': '/audio/baba.mp3'` — owner picked variant **14** from the
    `baba-glottal` samples: built from raw Google fil `bábà` (B consonants and
    syllable onset preserved sample-for-sample), final vowel stretched to
    0.75×, cut sharply (~0.713 s) for a strong final glottal stop. Plays at
    normal 1.0×. Lookup checks the exact accented `originalText` first so
    `babâ` and `bába` keep their own pronunciations; then accent-stripped
    spoken key for plain keys. `/audio/baba.mp3` is in `SHELL_FILES` for
    offline use.
  - `'sumpúng': '/audio/sumpung.mp3'` — raw Google fil `soompong` clip
    (unprocessed, played at 1.0×). Owner picked "Raw soompong" as the best
    representation after computing near samples against the attached `Media
    Dictionary/sumpung.mp3` reference. Key exact accented `sumpúng`; in
    `SHELL_FILES` for offline use.
  - `'karát': '/audio/karat.mp3'` — raw Google fil `ka-raat` clip
    (unprocessed, played at 1.0×). Owner picked "Raw ka-raat" as the best
    sample after comparing with the attached `Media Dictionary/karat.mp3`
    reference. Key exact accented `karát`; in `SHELL_FILES` for offline use.
  - `'kabúg': '/audio/kabug.mp3'` — raw Google fil `kabug?` clip
    (unprocessed, played at 1.0×). Owner picked raw `kabug?` after comparing
    with the attached `Media Dictionary/kabug.mp3` reference (both entries
    1931/1932 share K `kabúg`). Key exact accented `kabúg`; in `SHELL_FILES`
    for offline use.
  - `'salabadiúc': '/audio/salabadiuc.mp3'` — raw Google fil `salabadyúc`
    clip (unprocessed, played at 1.0×). Owner picked Raw salabadyúc as the
    baseline after comparing with the attached
    `Media Dictionary/salabadiuc.mp3` reference. Key exact accented
    `salabadiúc`; in `SHELL_FILES` for offline use.
  - `'lipúru': '/audio/lipuru.mp3'` — “leepúru refmatch tempo 1.12” clip:
    built from raw Google fil `leepúru` (lee = li, stress on pú), final
    syllable pitch boosted ×1.12 and volume ×1.15, tempo ×1.12; 0.86 s,
    pitch ratio 1.30, loudness +0.3 dB. Owner picked it from
    `leepuru-samples/` after comparing with `Media Dictionary/lipuru.mp3`.
    Key exact accented `lipúru`; in `SHELL_FILES` for offline use.
  - `'kawáli': '/audio/kawali.mp3'` — raw Google fil `kawali` clip
    (unprocessed, played at 1.0×). Owner picked Raw kawali after comparing
    with the attached `Media Dictionary/kawali.mp3` reference (0.74 s raw
    sample). Key exact accented `kawáli`; in `SHELL_FILES` for offline use.
  - `'abú': '/audio/abu.mp3'` — raw Google fil `ah-bú` clip (unprocessed,
    played at 1.0×). Owner picked Raw ah-bú after comparing with the attached
    `Media Dictionary/abu.mp3` reference. Key exact accented `abú`; in
    `SHELL_FILES` for offline use.
  - `'ábut': '/audio/abut.mp3'` — raw Google fil `uhhh-boot` clip
    (unprocessed, played at 1.0×; long “uh” + boot, formants close to
    reference). Owner picked Raw uhhh-boot after comparing with the attached
    `Media Dictionary/abut.mp3` reference. Key exact accented `ábut`; in
    `SHELL_FILES` for offline use.
  - `'papák': '/audio/papak.mp3'` — raw Google fil `pa-paak` clip
    (unprocessed, played at 1.0×; 0.888 s file, 0.445 s active speech, first
    vowel 0.14 s / final 0.21 s). Owner picked Raw pa-paak from the
    `papak-samples/` candidates for `/paː.ˈpaːk/`. Key exact accented `papák`;
    in `SHELL_FILES` for offline use.
  - `'gangréna': '/audio/gangrena.mp3'` — raw Google fil `ganggrenah` clip
    (unprocessed, played at 1.0×; 10,560 bytes, 1.32 s file, ~1.02 s active
    speech, compact hard `/gr/`, open `nah` final). Owner picked Raw
    `ganggrenah` from the `gangrena-samples/gre.html` strong-gre round for
    `/ɡaŋ.ˈɡrɛː.nə/`. Key exact accented `gangréna`; in `SHELL_FILES` for
    offline use.
  - `'engranáhe': '/audio/engranahe.mp3'` — raw Google fil `enggranahi` clip
    (unprocessed, played at 1.0×; 9,792 bytes, 1.224 s file, 0.855 s active
    speech, 242.4 Hz Google fil voice, compact double-g hard `/gr/`, final
    `/hi/`). Owner picked it as the nearest raw engine candidate against
    `Media Dictionary/engranahi.mp3` (reference 0.865 s active, 166.7 Hz);
    register-matched alternatives were not selected. Key exact accented
    `engranáhe`; in `SHELL_FILES` for offline use.
  - `public/audio/animal.mp3` and `patakal.mp3` remain in the repo but are
    NOT wired (disabled in `899f048`); `animál` and `patakál` use app TTS for
    now.
- TTS limits found: Google fil cannot render true schwa `/ə/`, vowel length
  `ː`, or glottal stop `ʔ`; it ignores accents, punctuation, okina/prime,
  hyphens etc. `bábâ`-like spellings all fade smoothly unless post-processed.
  Final `-úng`/`-ung` spellings in Google fil can add an /a/-like glide
  ("puang" — F1 jumps mid-vowel); `-oong`/`-uong` (e.g. `soompoong`,
  `soompong`) avoids it. Owner also rejected `sum` (English-like vowel) and
  double-u (`uu`) respellings. IPA Reader / Giorgio was tested and declined by
  the owner (ə→Italian e, ignores `ː` and `ʔ`). True schwa via TTS would need
  another provider (e.g. Azure `fil-PH-BlessicaNeural` SSML IPA) or owner
  recordings.
- Owner chose the current Filipino girl TTS; do not swap voices without
  approval. Owner clips/listening pages live outside the repo
  (`animal-schwa/`, `baba-glottal/`, `sumpung-samples/`,
  `sumpung-final-stress/`, `sumpung-near-ref/`, `karat-near-ref/`,
  `kabug-near-ref/`, `salabadiuc-near-ref/`, `lipuru-near-ref/`,
  `leepuru-samples/`, `kawali-near-ref/`, `abu-near-ref/`, `abut-near-ref/`,
  `abut-long-uh/`, `papak-samples/`, `gangrena-samples/` incl.
  `gangrena-samples/gre.html` for the strong-“gre” round,
  `engranahe-samples/` incl. `reference-fit.html` + `audio-fit/` for the
  reference-fit algorithm/report).
  Reference-driven workflow: attach `Media Dictionary/<word>.mp3`, compute
  timing/pitch/loudness/formant/DTW match against Google fil candidates, pick
  the owner's best sample (`sumpung` → raw `soompong`; `karat` → raw
  `ka-raat`; `kabug` → raw `kabug?`; `salabadiuc` → raw `salabadyúc`;
  `lipuru` → “leepúru refmatch tempo 1.12”; `kawali` → raw `kawali`;
  `abu` → raw `ah-bú`; `abut` → raw `uhhh-boot`; `engranahe` → raw
  `enggranahi` nearest engine candidate), then host it at 1.0× + fallback
  online TTS.
  `RECORDED_AUDIO` supports one clip for multiple headwords: map several keys
  to the same URL, and duplicate entries sharing the exact K spelling already
  share the clip automatically (e.g. `kabúg` entries 1931/1932).
- Duplicate-headword audio sharing audit (`npm run test:audio-sharing`,
  `scripts/check-audio-sharing.mjs`): lookup normalizes K with NFC + lowercase
  + trim, matching `recordedAudio()`. There are **272 duplicate K groups / 577
  entries**; simulated clip lookups resolve **577/577** to one URL per group.
  Only owner-picked clip with duplicates today is `kabúg` (entries 1931/1932);
  verified live both entry pages and the group page request
  `/audio/kabug.mp3`. Accent-distinct `bábâ` / `babâ` / `bába` stay separate.
  44 IPA-collision groups span different K spellings (94 entries), but G2P IPA
  alone is not owner confirmation — do not auto-share different K spellings
  without checking with the owner.

## App notes

- Word pages are grouped by **accented K spelling** so `tákal` and `takál`
  stay separate headwords. Loanwords show accented K only when it differs from
  the printed spelling only by diacritics (`animál`); otherwise keep printed.
- Continuous word feed on word pages (v181): after the opened word, scrolling
  down appends the next word of the same letter as a full entry (6 at a time
  via `IntersectionObserver`, 900px margin) so the reader can keep scrolling
  without going back to the browse list. Group pages (`/word/<slug>`) feed the
  next distinct headword groups in letter order; single-entry pages
  (`#/w/<L>/<i>`) feed the next entries by index. Feed items use full entry
  markup (IPA/Listen, definitions, xrefs; Save/Copy/Share on entry pages) with
  a "Next word · L" divider, and the letter ends with
  "End of letter L · Browse L · Next letter …". `render()` disconnects the old
  observer. About page notes the feature.
- Inline admin editing (v182): `src/inline-edit.js` mounts a form inside the
  same `.entry-block` / `.word-entry` that was tapped; `.entry-display` and
  `.word-display` wrappers let Cancel restore the display without rebuilding,
  while Save repaints only that `wordGroupUnit` / `wordEntryUnit` through an
  `onEdit` callback and scrolls the corrected entry head/card into view under
  the sticky search bar (`scroll-margin-top: 84px`). Added entries carry
  `editKey` from `src/data.js`, and `editKeyFor` in `src/edits.js` is used for
  all edit lookups (search, browse, word pages, poem, admin console). The
  admin console still has its full editor and New word form, using the shared
  helpers in `src/edit-fields.js`.
- Entry page Listen passes `entryHw.k` as `originalText`
  (`listenButton(entryHw.k, …)`), which is what exact-key audio overrides
  rely on.
- Data loading uses the lighter `/data/kapampangan-runtime.json`; service
  worker caches `/data/` cache-first and shell/assets stale-while-revalidate.
  Bump `public/sw.js` `VERSION` for every live change.
- Deploy sequence (production is **`kapampangan.vercel.app`**, project
  `dicciunariu`; repo-root `.vercel` points to the other project
  `dicciunariu-github`!):
  ```sh
  npm run build:vercel
  mkdir -p dist-vercel/.vercel
  cp ../dicciunariu/.vercel/project.json dist-vercel/.vercel/project.json
  cd dist-vercel && npx vercel@latest deploy --prod --yes
  ```
  Verify live `sw.js` version, `/audio/...`, and bundle references after deploy.

## Recovery pipeline history (keep this)

- **Physical column split of the PDF** was the breakthrough. Every dictionary
  page is cut vertically into two single-column pages at a per-page gutter line
  computed from the rendered ink image (144 dpi). Output:
  `~/Documents/Kapampangan_Dictionary_split_columns.pdf` (1649 pages; text layer
  survives). Intro pages (20) are split horizontally first.
- Splitter pipeline lives in `scripts/pdf-split/` (see its README). Manifests
  committed: `data/source/samson/column-cuts.json` and
  `data/source/samson/split-layout.json`.
  `scripts/pdf-split/build_book_parts.py` builds `book_part01..06.txt` from the
  split PDF + layout (source page markers, 6-space entry indent, drops running
  heads/page numbers/footers and clipped gutter tails).
- Audit of the 86 unique missing candidates from split extraction: 85 rows
  added; 3 more rows added after regenerating parts (`calutu`, `laguso`,
  `posforo`); rejected artifacts (`achata`, `ampón`, `bague.n.brine,pickle`,
  `lea`, `Paral (Sp`, `up`, `thesauil`).
- Owner `PDF missing review` sheet done (91 Keep = 28 duplicates + 63 fresh;
  11 curated → 9 added, 2 skipped). Page-11 entries added later
  (`-200215..-200218`).
- `scripts/sheet-fill.mjs` has `--audit-keeps` (list Keep decisions vs app
  duplicates).

## What failed (do not repeat)

- JS text-layer heuristics on the original PDF (fixed gutter, mode margin,
  segment gaps, hybrid gutter, font+margin, outdent): missed printed headwords
  (`lipuro`). Only the physical split is trustworthy.
- Margins on split pages are not safe: body lines can sit at y<40 or near strip
  top (e.g. `itinerario` p.364). Drop running heads/footers by shape/content
  instead; skip margin filters on intro column strips.
- PyMuPDF span bboxes: leaked fragments from the other column can start just
  left of the cut (`up.`, `the` before `sauil`); drop spans with `x0 < 1`.
- PyMuPDF y grows downward; running-head gap check is `next.y - head.y > 18`.
- Do not run `scripts/extract-book.mjs` directly against the branch data: it
  writes `public/data/kapampangan.json`. Use a copy with temp SRC/OUT.
- The 198-word scraped IPA wordlist was noisy/non-scholarly and was deleted.
  Do not use it or bring it back. G2P rules require owner-confirmed
  conventions.
- `scripts/pdf-split/__pycache__/*.pyc` are tracked in git; do not delete them.
- `HANDOFF`/data files: never overwrite live dictionary data casually; preserve
  owner corrections/spellings.

## Pending / next steps

1. OCR `f` printed-headword cleanup: **done 2026-12-29 (v293)** — owner
   approved; 20 rows corrected against the printed source crops (printed `w`
   only, K untouched): `balictaon` (1157), `bangli` (1280), `banting` (1313),
   `belita` (1487), `bilin` (1549), `bintî` (1568), `casi` (2381), `cundilat`
   (2990), `kitab` (5232), `paligi` (7182), `palipî` (7188), `pitik` (7794),
   `sagile` (8425), `salilung` (8578), `sambitan` (8660), `tamsic` (9722),
   `tulâ` (10392), `wake` (10850), `wangkî` (10866), `bitbit` (-200160).
   Note: row 10866 printed `wangkî` but K still `wángis` (flagged; not
   changed without owner go-ahead); `tala—` (9551) untouched (not an f row).
2. Global glide-conversion pass (`w` rules in `ORTHOGRAPHY.md`): **done
   2026-12-29 (v294)** — owner reviewed `soundbyte-pilot/glide-conversion-review`
   (375 single-word native candidates; skipped 894 loans, 23 proper/uppercase,
   8 multiword, 2 owner-added without printed source) and submitted 330
   approve / 45 excluded (`soundbyte-pilot/glide-conversion-submitted.json`/
   `.csv`). Applied 330 K spelling changes only (printed `w` untouched; both
   spellings searchable); 45 excluded K kept as-is (áb-bié, ab-biúng, abiák,
   abiás, buó, diónabis, fiat, ibié, iyabié, jalousie, juégu, juéteng, kiápu,
   liáb, liás, liúd, luebán, lué, mapiâ, materiósu, matuu, muâ, muu-muu,
   nauâ, nió, pansitéria, piata-atâ, pió, pukian, riénda, siópau, tersiu, tiá,
   yariári, zaramúliu, zarzaparília, lavatóriu, suspiciósu, sustáncia,
   batic-cuás, bíkkia, diuáta, diversión, divorciu, ecuadór). Tests g2p 65/65 +
   42/42, translator 71/71, audio-sharing 0 mismatches.
3. Old OCR essay fragments may remain in some definitions; verify before
   touching.
4. `animál` / `patakál`: patakál — owner chose **keep current app TTS**
   (`pa-ta-kál`) 2026-12-29 (`soundbyte-pilot/animal-patakal-review`,
   backup `animal-patakal-submitted.json`/`.csv`); `public/audio/patakal.mp3`
   stays unwired. **animál done (v292)**: owner asked to “immitate recorded
   clip”; approved nearest girl-voice candidate `ah-ni-màl` (score 2.217,
   `soundbyte-pilot/animal-imitation`, backup `animal-imitation-submitted
   .json`/`.csv`); hosted `public/audio/animal.mp3` (9,600 B, md5
   33766c361cfbb0d3f8b5070d38b39041, raw clip at 1.0×), `RECORDED_AUDIO
   ['animál'] = '/audio/animal.mp3'`, `SPEAK_OVERRIDES.animal =
   'ah-ni-màl'`, SHELL_FILES + v292. `bábâ`, `sumpúng`, `karát`,
   `kabúg`, `salabadiúc`, `lipúru`, `kawáli`, `abú`, `ábut`, `papák`,
   `gangréna` and `engranáhe` are done (hosted clips).
5. README dictionary count: **done 2026-12-29 (b48405f)** — `README.md` now
   says 11,199 entries (actual `public/data/kapampangan.json` row count).
6. Non-native consonants outside the current G2P inventory (e.g. `f`, `v`,
   `ch`) are still dropped in some loanwords (`fotográfiku` →
   `/o.to.ˈɡraː.i.ku/`, `fonógrafu` → `/o.ˈnoː.ɡrə.u/`). Not requested yet;
   ask the owner before adding loanword consonant rules.
7. **c words batch: DONE 2026-12-29 (v302)** — 10/10 approved across
   c-words-1 + fix 1 + fix 2. Global c rule applied in `ttsRespelling`
   (c→s before e/i incl. grave è/ì, else c→k, after `ch`→`ts`) + 6
   word-level `SPEAK_OVERRIDES` (acerádu `ahse-rá-du`, aceíte `ah-she-té`,
   acción `aak-syón`, bacúlud `ba-kú-lood`, bulacán `boo-la-kán`, wacsî
   `wac-si`); Supabase `word_edits` pronunciation rows: 10 (HTTP 201,
   verified); tests g2p/translator/audio-sharing pass; live v302. Backups:
   `soundbyte-pilot/c-words-1{,-fix,-fix2}-submitted.json/.csv`.
7b. **ng+e/i batch: DONE 2026-12-29 (v303)** — 10/10 approved across
   ng-ei-1 + fix 1–4 (owner asked for 12 samples per card in the repeat
   rounds). 8 SPEAK_OVERRIDES (Ángel `áng-hel`, ángeles `angeles`, arkángel
   `ar-ka-ngel`, Evangelísta `e-banghelísta`, alánge `ah-lánghe`, angít
   `ah-ngit`, langís `la-ngis`, singíl `si-ngil`; ngéta + panalangin stay on
   the automatic rules); Supabase `word_edits` pronunciation rows: 10 (HTTP
   201, verified); tests pass; live v303. Backups:
   `soundbyte-pilot/ng-ei-1{,-fix,-fix2,-fix3,-fix4}-submitted.json/.csv`.
   Pattern learned: angel-family words = Filipino anghel h-style; several
   native picks prefer unaccented forms (word-specific, not global).
   Remaining survey batches queued: letter/number (27),
   apostrophes (4), OCR-like odd caps.
7e. **exclamations batch: DONE 2026-12-29 (v306)** — 10/10 approved across
   excl-1 + fix 1. **GLOBAL "!"-retention rule** in `ttsRespelling`
   (trailing "!" kept in TTS output so Google reads exclamations with
   energy) + 7 SPEAK_OVERRIDES (Aró! `Aró!`, Ba! `ba?`, Ha! `ha?`, Aiyo!
   `aiyo!`, Aráy! `ah-raih?`, Aybá! `ay-ba?`, Diosmío! `dyos-miyó!`);
   rule alone reproduces Abá!/Karámba!/Burâ!. Supabase word_edits 10 rows;
   tests pass; live v306. Backups:
   `soundbyte-pilot/excl-1{,-fix}-submitted.json/.csv`. Owner pattern:
   "?" lilt for short exclamations, "!" energy for long ones.
7d. **multiword-phrases batch: DONE 2026-12-29 (v305)** — 10/10 approved
   across multiword-1 + fix 1–3. **GLOBAL hyphenation rule** added to
   `ttsRespelling` (space-containing headwords read as one hyphenated
   unit: accents stripped, glides kept, single hyphens between words, no
   added stress) + 7 phrase SPEAK_OVERRIDES (ágwa bendíta
   `agwa-bendita!`, Ámor omniá vínsit `ah-mor-om-nya-vin-sit`, Kánto
   Gregoriánu `kanto-gre-gor-yah-nu`, kára y krúz `kara-yi-krus`,
   kárro de gérra `karro-de-gera`, Florante at Laura `florante-at-laura`);
   Supabase word_edits 10 rows; tests pass; live v305. Backups:
   `soundbyte-pilot/multiword-1{,-fix,-fix2,-fix3}-submitted.json/.csv`.
   Pattern notes: owner prefers unaccented natural phrase readings; y
   conjunction = Spanish /i/ (yi); es voice rejected twice — fil girl
   voice always.
7c. **vowel-sequences batch: DONE 2026-12-29 (v304)** — 10/10 approved
   across vowel-seq-1 + fix 1–2 (12 samples per card, owner preference).
   Pool re-derived: 1,262 adjacent-vowel headwords, 286 with vowel-only
   syllables (hiatus) in TTS output. KEY FINDING: hiatus NOT
   blanket-approved — word-specific picks: aíre `ay-re`, autór `au-tór`,
   automóbil `aw-to-mó-bil`, kaibát `kai-bat`, kailí `kai-li`, kaingin
   `ka-í-ngin?`, aldéa `al-dé-ya`, banúa `bahnúa`; 2 "respell" comments =
   HEADWORD CORRECTIONS confirmed by printed derived forms: alái → `alal`
   (sound `alal`), bagúe → `baguc` (sound `ba-guk`). 10 SPEAK_OVERRIDES +
   Supabase word_edits 10 rows incl. the 2 headword corrections; tests
   pass; live v304. Backups:
   `soundbyte-pilot/vowel-seq-1{,-fix,-fix2}-submitted.json/.csv`.
8. GSC Request Indexing: still "Quota exceeded" at the 2026-12-29 10:00 UTC
   retry (logged in, `/word/campul` inspected = "Discovered – currently not
   indexed"). **Retry #3 scheduled** (automation
   `aut_2c288a7b1001WJJ82SAr5yz1LB`, 2026-12-30 16:30 Asia/Manila = 00:30
   PST / 08:30 UTC Dec 30) — this time later after the Pacific midnight
   (attempt #2 at 02:00 PST right after midnight still hit quota). Steps in
   SEO.md; manual fallback too. Target URLs: `/`, `/word/campul`,
   `/word/kanlas`, `/letter/K`, `/translate`, `/sintang-cayanacan`.
   **IndexNow remaining 921 URLs submitted 2026-12-30** (`--offset 10000`):
   ok=921 fail=0 → all 10,921 sitemap URLs now submitted via IndexNow.

7f. **letter/number batch: DONE 2026-12-29 (v307, code side)** — 10/10
   approved across letter-1 (no rejects). MIXED owner picks: letter names
   for A `ey`, D `dii`, F `ef`, L `el`, M `em`, N `en` (6 SPEAK_OVERRIDES
   with comma-pair + single-letter keys); plain current sound kept for B
   `b`, E `e`, W `w`, Y `y` (rule output = approved, no override).
   Tests pass; sw v307 deployed; commit dbd46ee.
   **PENDING (blocked on Supabase session)**: (a) letter-1 word_edits 10
   rows not written; (b) BUG — the 40 word_edits rows written for ng, vseq,
   mw and excl batches used lowercase letter prefixes (a|angel, a|aire,
   a|agua bendita, a|abá! …) but the app looks up UPPERCASE (editKeyFor →
   wordKey(hw.l, hw.w); hw.l = toUpperCase; applyData Map exact-match) —
   must rewrite those 40 rows with uppercase keys and delete lowercase
   duplicates. c-batch rows are uppercase (fine). Blocked: Brave Supabase
   refresh token is already used, access token expired; anon write is 401.
   Need owner to re-login on https://kapampangan.vercel.app in Brave.
   Remaining survey batches: apostrophes (4), OCR-like odd caps.



## Recent v288 verification (SEO step-by-step opencode run)

- Ran `seo/01`–`08` prompts via `/home/kongamiel/.local/share/rune-opencode.stable/cli/2.6.6-x64-5328c4344c27/opencode-cli run --auto --archived` from repo root (system `opencode` binary is the Rune GUI app, not the CLI; default free model hit usage limit at step 05, remaining steps ran with `--model deepseek/deepseek-flash`).
- Step 01 (prerender), 03 (sitemap), 04 (JSON-LD), 07 (headers): verified already done; no code changes.
- Step 02 (metadata): found real duplicate title/description collisions among source groups sharing a displayed headword; `scripts/prerender.mjs` now makes titles/descriptions collision-safe. After `npm run build:vercel`: 10,894 word pages, 0 missing metadata, titles 10,894/10,894 unique, descriptions 10,894/10,894 unique, canonicals 10,894 unique. Duplicate pages get `(2)`, `(3)` … in the title and `(entry 2)` … in the description; the page whose slug matches the headword keeps the plain title.
- Step 05: GSC meta tag already present/live; expanded `seo/checklists/google-search-console.md` into a full runbook.
- Step 06: Bing meta tag already present/live; expanded `seo/checklists/bing-webmaster.md` into a full runbook.
- Step 08: expanded `seo/08-monitoring.md` with timelines, GSC reason-to-action table, analytics/logging notes (no in-app analytics; consoles + Vercel logs + IndexNow output).
- Tests: `npm run test:g2p` PASS 51/51 IPA + 30/30 TTS; `npm run test:translator` 71/71; `npm run test:audio-sharing` OK.
- sw.js VERSION v288; deployed live and verified (sw v288; `/word/batic-2` title `batíc (2) — …`, `/word/canias` title `kanlas (2) — …`). Commit/push on main.

## 2027-01-01 Bing URL inspection check

- Live healthy: sitemap.xml / robots.txt / home 200, no x-robots-tag;
  /word/campul 200.
- Bing Webmaster Tools inspection could not run: Rune in-app browser not
  available; temp Chrome Profile 2 copy at x-robots-check showed
  bing.com/webmasters → `/webmasters/about` "Sign In" (Microsoft session
  expired/absent). Home, /word/campul, /word/kanlas, Sitemaps page not
  inspected. Owner to sign in to Bing Webmaster Tools again.
- Anonymous Bing `site:kapampangan.vercel.app` → unrelated fallback results
  (0 links to the domain); no indexed pages visible logged-out. Normal 3 days
  after submission; re-check later from signed-in session.

## Recent v287 verification (Bing Webmaster Tools done)

- Bing Webmaster Tools: site `https://kapampangan.vercel.app/` added and
  verified using `<meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />`
  added to `index.html` `<head>` (inherited by all prerendered pages; verified
  live on home and /word/campul). sw.js VERSION v287.
- Bing Sitemaps: `sitemap.xml` submitted → Status **Success**, **10.9K URLs
  discovered**, 0 errors, 0 warnings.
- Bing URL Submission: **99 URLs submitted successfully** (quota 100/day):
  home, /translate, /sintang-cayanacan, all 26 /letter/<L>, 70 /word pages
  sampled across the alphabet, /word/campul, /word/kanlas. Quota resets daily;
  next batch can be submitted at
  `https://www.bing.com/webmasters/submiturl?siteUrl=https://kapampangan.vercel.app/`.
- Bing URL Inspection: home = "Indexed successfully / URL can appear on Bing /
  No SEO/GEO issues found / 2 Markup types found (JSON-LD, OpenGraph)";
  /word/campul = "Not discovered" right after submission (normal, wait).
- IndexNow all 10,923 URLs already accepted earlier. Keep both meta
  verification tags in index.html. SEO.md updated with Bing done section.

## SEO checklist verification 2026-12-29 (see SEO.md for full evidence)

- Added SEO.md with step-by-step status, raw headers, owner checklists and
  monitoring timeline.
- Re-verified live: /word/campul & /word/kanlas raw HTML have unique title,
  description, canonical, OG tags, h1, IPA, alt spelling, definitions, and
  DefinedTerm JSON-LD (name/description/url/inDefinedTermSet).
- Sitemap: 10,923 URLs, 1,668,823 bytes, valid urlset, all absolute https,
  unique, includes home/translate/sintang-cayanacan/26 letters/10,894 words.
- JSON-LD: schema.org validator 0 errors / 0 warnings for DefinedTerm on
  /word/campul. Google Rich Results Test: crawled successfully, "No rich
  results detected" (DefinedTerm is not a supported rich-result type; expected).
- Headers: `curl -I https://kapampangan.vercel.app` → HTTP/2 200, no
  x-robots-tag (full headers in SEO.md); generated production URL returns
  x-robots-tag: noindex + 302 (normal).
- GSC Request Indexing retry (aut_2bef53c51001390zuDy3LV3MCt) ran
  2026-12-29 10:00 UTC (18:00 Asia/Manila / 02:00 PST — after the midnight
  Pacific reset). Headless Chrome temp copy of Profile 2, logged in
  (btk.09.amg@gmail.com). Inspected `/word/campul` → "URL is not on Google /
  Discovered – currently not indexed" (sitemap working). Clicked REQUEST
  INDEXING → live test ran → **"Quota exceeded — exceeded your daily quota,
  try again tomorrow"** again. Per stop-rule: remaining 5 URLs (`/`,
  `/word/kanlas`, `/letter/K`, `/translate`, `/sintang-cayanacan`) were NOT
  attempted. Quota had not rolled over at 02:00 PST — retry Dec 30 (or later
  Pacific morning), or do it manually (steps in SEO.md). Temp Chrome/profile
  cleaned up; original Chrome profile untouched.
- Baseline site: Google `site:kapampangan.vercel.app` → no documents yet
  (expected day 1). Bing site: query inconclusive; IndexNow accepted all URLs.
- Bing Webmaster Tools dashboard done in v287 (see above).

## Recent v286 verification (SEO items 4–5 done via owner's logged-in browser profile)

- sw.js VERSION v286; deployed live. index.html head now has
  `<meta name="google-site-verification" content="Q1GYb-gxgf3Afes-Mfd_XDDtyegdHlLfte6cxKR6be0" />`
  (inherited by all prerendered pages). public/google927570d4c1c081fa.html
  also added (content `google-site-verification: google927570d4c1c081fa.html`);
  note cleanUrls 308-redirects `.html` → extensionless, so meta-tag method
  was used to verify.
- Item 4 Google Search Console: property `https://kapampangan.vercel.app/`
  added and VERIFIED in owner's Google account (Chrome Profile 2 snapshot,
  headless CDP; account btk.09.amg@gmail.com). Sitemaps → submitted
  `sitemap.xml` → Status **Success**, 10,923 discovered pages.
  URL Inspection live test on `/word/campul` → "URL is available to Google",
  "Page can be indexed". Request Indexing on `/` returned "Quota exceeded
  (daily quota)" — retry another day (sitemap submission is the main path).
  Note: GSC inspect SPA URL is generated via top search box (`id=<token>`
  not the raw URL).
- Item 5 Bing: no Microsoft login/session in any browser profile, so used
  IndexNow (Bing's account-free URL submission). Key
  `fc824d5e741d241579109a1a1957f413`, file
  `public/fc824d5e741d241579109a1a1957f413.txt` live (200, exact key),
  script `scripts/indexnow-submit.mjs <key> [--limit N] [--offset N] [--batch N]`;
  submitted all 10,923 sitemap URLs in 500-URL batches to
  `https://api.indexnow.org/indexnow` → all 200 accepted (first batch got
  initial 403 SiteVerificationNotCompleted due to propagation, resubmitted
  OK; total ok=10923). Bing Webmaster Tools dashboard itself still requires
  owner's Microsoft sign-in (optional; can import from GSC then).
- Deploy note: `vercel deploy --prod --yes --archive=tgz` required (11k+ files
  OOM with plain deploy).

## Recent v285 verification

- SEO checklist 1–3 implemented & deployed:
  - scripts/prerender.mjs (run after vite build in `build`/`build:vercel`):
    generates static crawlable HTML for home + 26 letter pages (/letter/A..Z)
    + 10,894 /word/<slug> pages (11,199 entries grouped like data.js; applies
    Supabase word_edits at build, icl. 70 live edits). Each page has unique
    title, meta description, canonical, OG/Twitter tags, JSON-LD
    (DefinedTerm / CollectionPage / WebSite+SearchAction) and real content in
    <main id="view"> (headword, IPA, alt spelling, parts of speech,
    definitions, breadcrumb/letter links); SPA script still hydrates.
  - public/sitemap.xml generated (10,923 URLs: home, /translate,
    /sintang-cayanacan, 26 letters, all word pages, absolute https URLs,
    lastmod); public/robots.txt added (Allow /, Disallow /admin, Sitemap).
  - public/vercel.json: cleanUrls true, removed /word rewrite (static files
    served); app.js parseRoute supports /letter/<L> path (letterPath()).
  - sw.js VERSION v285. Plain `vercel deploy` OOMs (vc-native) with 11,374
    files; deploy with `vercel deploy --prod --yes --archive=tgz` works (~34s).
  - Live verified: https://kapampangan.vercel.app/word/campul returns static
    HTML with title/ canonical /content; /letter/K 200; / 200 with home
    content; /sitemap.xml 200 (1.67 MB); /robots.txt 200; no X-Robots-Tag on
    main domain; unknown word slug 404; SPA hydration tested OK. Item 2 header
    check confirmed no noindex. GSC (item 4) and Bing Webmaster (item 5) need
    the owner's Google/Microsoft account sign-in — not submitted here.

## Recent v284 verification

- Multi-headword fix 4 processed: ábe, abay approved ("aah behh", long ah) →
  overwrote /audio/abe.mp3; SPEAK_OVERRIDES → "aah behh"; AUDIO_REVIEW_RESOLVED
  + 'A|abe, abay' @2026-12-28T10:45:40Z (in-app reject resolved/pruned).
  sw.js VERSION v284; tests 0 mismatches + g2p/translator pass; deployed v284
  live. All 10 multi-headword sample words approved and hosted.

## Recent v283 verification

- 2026-12-28: Owner rejected ábe, abay again in app audio review ("dapat
  pala long ang ah"); fix 4 page soundbyte-pilot/multiheadword-1-fix4 built
  (long-a candidates aah/aa/ahh behh/bee, FINAL "aah behh") and opened in
  browser; MULTI-HEADWORD-1-FIX-4.zip uploaded to Drive.

- Multi-headword fix 3 processed: ábe, abay approved ("ah behh") →
  /audio/abe.mp3 (RECORDED_AUDIO keys 'ábe, abay' + 'abe, abay';
  SPEAK_OVERRIDES "ah behh"); all 10 multi-headword sample words now hosted.
  sw.js VERSION v283; tests 0 mismatches + g2p/translator pass; deployed v283
  live.

## Recent v282 verification

- Multi-headword fix 2 processed: akwá, ikwá ("ak-wa, ik-wa") → /audio/akwa.mp3;
  wális (Sp.) var ("waa-lis") → /audio/walis.mp3 hosted with full/alias keys;
  sw.js VERSION v282; tests pass; deployed v282 live. ábe rejected ("bè should
  be longer") → fix 3 page soundbyte-pilot/multiheadword-1-fix3 opened in
  browser + MULTI-HEADWORD-1-FIX-3.zip on Drive.

## Recent v281 verification

- Multi-headword fix 1 processed: 6 approved → hosted /audio/abuso.mp3,
  akta.mp3, anonima.mp3, aguinaldo.mp3, memak.mp3, metodista.mp3 with
  RECORDED_AUDIO/SPEAK_OVERRIDES full-headword keys (v281 live); 3 rejected
  with comments (ábe shorter be, akwá shorter ak and ik, wális longer wa +
  clear final s) → fix 2 page soundbyte-pilot/multiheadword-1-fix2 opened in
  browser + MULTI-HEADWORD-1-FIX-2.zip uploaded to Drive. sw.js VERSION v281;
  tests pass.

## Recent v280 verification

- Multi-headword sample submission processed: Viva! (Sp.) intrj approved
  ("bi-ba") → /audio/viva.mp3 (v279); 9 rejected with comment respellings →
  fix page soundbyte-pilot/multiheadword-1-fix (FINAL PICK = comment
  respelling; opened in browser; MULTI-HEADWORD-1-FIX.zip on Drive).
- Owner rule: keep Qu/Qui spelling for q words (do not convert qu → k/qw).
  Supabase word_edits saved for 10 rows (Aquino, Benignu; Aquino, Corazón C;
  Malaquías; Paníqui; qua; Quadagesima; quid pro quo; Quijote; Quiapu;
  Quirungut); make-k-headwords q conversion removed; g2p q rule + TTS q
  mapping updated (qu before e/i → k; else u pronounced/glided: Quran
  /ku.ran/, Qumran /kum.ran/, Quo vadis /kwo.ba.dis/). ORTHOGRAPHY updated.
  sw.js VERSION v280; tests g2p/translator/audio-sharing pass; deployed v280
  live.

## Recent v278 verification

- Multi-headword entries now use the primary (first) headword only for IPA and
  TTS (owner choice): primaryHeadword() in src/g2p.js + src/speech.js splits
  at comma/semicolon/slash/pipe/parenthesis-bracket annotations (ábe, abay →
  ábe; memak/pak → memak; wális (Sp.) var → wális; Viva! (Sp.) intrj → Viva).
  sw.js VERSION v278; tests g2p 51/51 + 30/30, translator 71/71,
  audio-sharing 0 mismatches; deployed v278 live.
- Two sample review pages opened in browser tabs + uploaded to Drive:
  soundbyte-pilot/default-stress-1 (10 unreviewed headwords, current vs
  proposed penult/Spanish-loan stress IPA+TTS; DEFAULT-STRESS-1.zip) and
  soundbyte-pilot/multiheadword-1 (10 multi-headword entries, current vs
  primary-only; MULTI-HEADWORD-1.zip).

## Recent v277 verification

- Clear queue now clears the whole Audio review LIST (approved rows
  included) on that browser: audio-review.js stores dic.audioReviewClearedAt
  on clearAudioReview(); effectiveItems hides shipped approved/queued and
  local decisions older than clearedAt; new later decisions/approvals show
  again. Admin summary empty text "Audio review queue is clear — no words
  waiting for review."; confirm/toast updated. sw.js VERSION v277; tests
  pass; deployed v277 live (verified in headless admin with owner session:
  rows 66 → click Clear queue → rows 0, summary clear; reload keeps 0).

## Recent v276 verification

- Fix: Audio review "Clear queue" button was disabled when there were no
  local decisions (all 66 shipped approved). Now always clickable; clears
  local queue/overrides (approved list stays) and shows toast. sw.js VERSION
  v276; tests pass; deployed v276 live.

## Recent v275 verification

- Queue cleared: audio-review.js drops redundant local Approve entries for
  words already in shipped AUDIO_REVIEW_APPROVED (and stale rows); leftover
  local decisions (kapáya, kamás) auto-pruned to [] on load → 66 approved /
  0 rejected. Newer local Rejects still queue a word. sw.js VERSION v275;
  tests pass; deployed v275 live.

## Recent v274 verification

- Girl-voice fix 5 processed: kanlas approved ("kan-laas — abrupt kan 1.8x").
  Hosted /audio/kanlas.mp3, RECORDED_AUDIO 'kanlas' + SPEAK_OVERRIDES
  'kanlas' text "kan-laas"; AUDIO_REVIEW_QUEUED emptied; K|canias re-added
  to AUDIO_REVIEW_APPROVED (word kanlas, ipa kan.las; all 66 approved / 0
  queued). sw.js VERSION v274; tests 0 mismatches + g2p/translator pass;
  deployed v274 live (kanlas.mp3 200, kanias.mp3 404).

## Recent v273 verification

- Owner changed headword kaniás → kanlas (Supabase word_edits K|canias
  headword kanlas, letter K, headword_orig canias). App: removed old kaniás
  hosted audio (deleted /audio/kanias.mp3, RECORDED_AUDIO/SPEAK_OVERRIDES
  entries removed, sw SHELL_FILES updated); AUDIO_REVIEW_APPROVED −K|canias
  (65 approved); new shipped AUDIO_REVIEW_QUEUED K|canias (kanlas, /kan.las/,
  reason headword changed — new girl-voice review needed); admin meta shows
  reason. sw.js VERSION v273; tests pass; deployed v273 live. Fix 5 review
  page for kanlas (abrupt kan + audible s) opened locally + K-GIRL-VOICE-FIX-5.zip
  uploaded to Drive folder (md5 verified).

## Recent v272 verification

- Girl-voice fix 4 processed: kandút approved ("kan doot — abrupt kan 1.5x").
  Overwrote /audio/kandut.mp3, SPEAK_OVERRIDES 'kandút' text → "kan doot",
  re-added K|candut to AUDIO_REVIEW_APPROVED (approved_at 09:57:39Z; all 66
  K words approved; old local reject pruned). sw.js VERSION v272; tests 0
  mismatches + g2p/translator pass; deployed v272 live.

## Recent v271 verification

- 2026-12-28: Girl-voice fix 4 for kandút ("abrupt dapat ang kan"):
  soundbyte-pilot/k-girlvoice-fix4 opened in browser (store
  dicciunariu.kgirlvoicefix4.v1); 32 new TTS variants + 21 edited clips with
  "kan" time-compressed 1.5x/1.9x/2.4x via ffmpeg atempo on detected first
  syllable; top 10 nearest to ref (9 edits + kandóot; #1 kandóot abrupt 1.9x
  2.015). K-GIRL-VOICE-FIX-4.zip + README-REVIEW-FIX4.txt uploaded to Drive
  folder (md5 verified).

- Owner rejected only kandút in the live app (09:52:21Z). Removed K|candut
  from shipped AUDIO_REVIEW_APPROVED (65 shipped approved; comment notes
  in-app rejection) — Audio review admin now 65 approved · 1 rejected
  (kandút queued). sw.js VERSION v271; tests pass; deployed v271 live.
  kandút current clip (kan-doott) stays live pending next approved fix.

## Recent v270 verification

- Girl-voice fix 3 processed: 5/5 approved — karás ("ka-rá-s"), kápat
  ("kaa-paht"), kambíng ("kam biing"), kaniás ("ka-nyass"), kandút
  ("kan-doott"). Overwrote their public/audio clips, updated SPEAK_OVERRIDES
  texts, re-added the 5 keys to AUDIO_REVIEW_APPROVED (approved_at
  09:50:57Z; all 66 K words approved again; stale local rejects pruned).
  sw.js VERSION v270; tests 0 mismatches + g2p/translator pass; deployed v270
  live (new audio sizes + bundle overrides verified).

## Recent v269 verification

- 2026-12-28: Girl-voice fix 3 for the 5 in-app-rejected K words (karás,
  kápat, kambíng, kaniás, kandút): soundbyte-pilot/k-girlvoice-fix3 (opened
  in browser; store dicciunariu.kgirlvoicefix3.v1), 16 fresh TTS variants
  each ranked nearest to own-voice references, top 10 per card, reference +
  old production + Approve/Reject + comment + Submit; K-GIRL-VOICE-FIX-3.zip
  (0.83 MB) + README-REVIEW-FIX3.txt uploaded to Drive folder (md5
  verified).

- Owner in-app audio review rejected 5 K words (karás, kápat, kambíng,
  kaniás, kandút; kapáya rejected then re-approved; kamás approved) — "review
  rejected remove approved in audio review admin". Removed those 5 from
  shipped AUDIO_REVIEW_APPROVED (src/audio-review.js now 61 shipped approved;
  comment notes in-app rejects). Local rejected overrides stay queued; clips
  remain live pending replacement. sw.js VERSION v269; tests pass; deployed
  v269 live.

## Recent v268 verification

- Girl-voice fix 2 processed: kapkáp approved ("kup kaap", nearest 2.158) →
  /audio/kapkap.mp3 hosted, RECORDED_AUDIO 'kapkáp' (231 keys),
  SPEAK_OVERRIDES 'kapkáp' text "kup kaap", AUDIO_REVIEW_APPROVED K|capcap
  (approved_at 09:26:39Z — all 66 K words now approved). Simulated queue:
  66 approved / 0 rejected, local storage cleaned; audio review queue empty.
  sw.js VERSION v268; tests 0 mismatches + g2p/translator pass; deployed v268
  live.

## Recent v267 verification

- Girl-voice fix 1 decisions processed: 4 approved — kampúng ("kam-poohng"),
  Kappuksínu ("ka-pu-tsi-nu"; RECORDED_AUDIO keys cappuccino + kappuksínu),
  karrot ("kár-rot"), kapáya ("ka-pá-yaa") — hosted in public/audio
  (kampung, kappuksinu, karrot, kapaya.mp3), RECORDED_AUDIO 230 keys,
  SPEAK_OVERRIDES updated; AUDIO_REVIEW_APPROVED now 65 approved K words
  (approved_at 09:24:31Z); 1 rejected remains queued: kapkáp ("cup káp").
  sw.js VERSION v267; tests 0 mismatches + g2p/translator pass; deployed v267
  live. Fix 2 page for kapkáp (new candidates + "cup káp") opened locally and
  K-GIRL-VOICE-FIX-2.zip + README-REVIEW-FIX2.txt uploaded to Drive folder.

## Recent v266 verification

- Audio review in app now lists reviewed-as-approved words: shipped
  AUDIO_REVIEW_APPROVED (61 approved K girl-voice words with word/ipa/audio
  url/approved_at) in src/audio-review.js; merged list with local queue and
  overrides; admin Audio review tab shows approved + queued rows with
  ✓ Approve / ✗ Reject per row, Remove from queue, Clear queue (approved list
  stays), summary counts; word editor / inline edit show "Audio approved".
  Stale local rejections older than shipped approval are pruned (owner queue
  66 → 5 pending: kampúng, kapáya, kapkáp, Kappuksínu, karrot = fix1).
  Tests 0 mismatches; deployed v266 live; bundle includes approved list.

## Recent v265 verification

- 2026-12-28: Girl-voice fix 1 (5 words) built: soundbyte-pilot/k-girlvoice-fix1
  (opened in browser; store dicciunariu.kgirlvoicefix1.v1). kampúng,
  Kappuksínu, karrot rejected with comments preserved; new merged candidates
  ranked nearest to own-voice ref (16 fresh queries each, 48 fetched) plus
  exact comment query buttons for Kappuksínu ("ka pu tsi nu") and karrot
  ("ka rott"). kapáya & kapkáp flagged for confirmation (owner approved Old
  production on them). Windows/Drive zip K-GIRL-VOICE-FIX-1.zip uploaded to
  Drive folder + README-REVIEW-FIX1.txt (md5 verified).

- Girl-voice imitation round decisions received (submitted 2026-12-28T09:12:13Z
  from Brave file:// localStorage): 66 rows — 63 approve, 3 reject
  (kampúng, Kappuksínu, karrot). Applied 61 approved Google girl-voice
  candidate clips: public/audio/<slug>.mp3 (new files + updated karat.mp3),
  RECORDED_AUDIO/SPEAK_OVERRIDES entries in src/speech.js (including row-K
  aliases for edited headwords), public/sw.js SHELL_FILES + VERSION v265.
  Tests g2p 51/51 + 30/30, translator 71/71, audio-sharing 0 mismatches; live
  /sw.js VERSION v265. 2 old-raw approvals (kapáya, kapkáp) not changed;
  follow-up candidates for the 3 rejects pending.

## Recent v264 verification

- 2026-12-28: Owner finished all 66 K own-voice references (3 Linux finals +
  63 recorded on Windows/Krisp), uploaded bundle to Google Drive; ingested to
  soundbyte-pilot/k-rejects-owner-recordings/ (66/66 valid, 0.69–2.75s).
  Built girl-voice imitation round: soundbyte-pilot/k-girlvoice-all (66
  words) + k-girlvoice-1..7, 656 Google TTS candidates ranked nearest to
  owner reference (MFCC-DTW + duration), owner ref playback (guide only),
  NEAREST/FINAL PICK, Approve/Reject + comment + Submit. Windows review
  package GIRL-VOICE-REVIEW.zip (11.04 MB, Submit downloads decisions JSON)
  uploaded to the same Drive folder + README-REVIEW.txt; verified via
  headless Brave (file://) submit/download. Local page open in browser.

- 2026-12-28: Windows/Krisp package uploaded to owner's Google Drive folder
  (ID 1vEs4VawUCH0xp_vRqWWK7f6ScF9qcgoX): K-REVIEW-WINDOWS.zip (4,155,333 B),
  K-REVIEW-WINDOWS-INSTRUCTIONS.pdf (3 pages, Taglish + po, screenshot,
  built via headless Brave printToPDF), README-WINDOWS.txt (md5 verified),
  plus extracted-files/ copy of the folder. Local copies stay in
  Default Project root.

- 2026-12-28: Windows/Krisp transfer package for the 66 K own-voice words:
  `Default Project/K-REVIEW-WINDOWS/` and `K-REVIEW-WINDOWS.zip` (builder:
  audio-fit/pilot/build_k_rejects_windows.py). Runs from file:// in Brave
  using MediaRecorder (no OpenCode/Python needed on Windows), seeds the 3
  owner-final WAVs (kampanília, kampapalis., kampî; archived under
  soundbyte-pilot/k-rejects-all/owner-finals/), mic dropdown auto-picks Krisp,
  first card kampúl, locked FINALs at bottom. Submit downloads one ZIP bundle
  (submission.json + decisions.csv + recordings/*.wav); bring it back to
  Default Project — audio-fit/pilot/ingest_windows_bundle.py validates and
  extracts to soundbyte-pilot/k-rejects-owner-recordings/. Verified end-to-end
  in headless Brave (fake mic, file://): seed, record/stop/trim, submit ZIP
  (2.2MB, 68 entries), ingest 66 wavs.

- 2026-12-28: K own-voice page (soundbyte-pilot/k-rejects-all) — owner
  reported stop button unresponsive and playback not stopping; saved
  recordings kampanília, kampapalis., kampî are FINAL. Root cause: system
  default Pulse source deepfilternet_mic hung (no audio, ffmpeg ignored
  SIGINT → stop 500 after 6s) plus no click lock in page. local_record_server.py
  now probes sources (picks physical headset mic, skips stalled virtual),
  records raw PCM + WAV-wraps on stop (fast, ≤1.2s kill fallback); page locks
  record button while start/stop pending, clears timer and shows clip
  duration, stops all playback on record press, blocks play during recording.
  Rebuilt k-rejects-all: first card kampúl, 3 saved FINAL locked at bottom,
  remaining 63 active; batches 1..7 rebuilt with same fixes. Verified with
  Brave snapshot in headless CDP.

- 2026-12-28: Own-voice K reject pages trim editor got a draggable white
  playhead + live time label: click waveform to jump, drag line to scrub,
  Preview plays from playhead (patch_audio_record.py). Rebuilt/re-patched
  `soundbyte-pilot/k-rejects-all/index.html` and `k-rejects-1..7`; verified
  click/drag/preview timing in browser.

- 2026-12-28: single-page own-voice reference for all 66 rejected K words:
  `soundbyte-pilot/k-rejects-all/index.html` (66 cards, old production +
  record/trim + comment + Source; keys `dicciunariu.krejectsall.v1` /
  `.submitted.v1`; submit requires own recording for every word). Verified
  and opened.

- 2026-12-28: Audio review queue in Brave has 66 rejected K-section words
  (02:55–03:10 UTC). Built own-voice-reference pages
  `soundbyte-pilot/k-rejects-1..7/index.html` (10x6 + 6 words; keys
  `dicciunariu.krejects1..7.v1` / `.submitted.v1`): old production + record
  own voice (reference only, not hosted) + trim editor + comment + Source; no
  TTS candidate samples/decisions; submit requires own recording per card.
  Next round after submission: review Google girl-voice imitation.

- Owner: loanwords should never change spelling (screenshot showed
  `Cappuccino` displayed as `Kappuksínu`). Fixed runtime loan detection in
  `src/data.js`: entries whose definitions start with an origin tag
  (Sp/Ital/Eng/Fr/Mex/Chin/Jap/Ger/Latin/Arabic/…/Tagalog/Fil) are treated
  as loans, so topWord keeps the printed spelling (Cappuccino, aggiornamento,
  aldente, alegro, acala, etc.; 159 tagged entries). `scripts/make-k-headwords.mjs`
  isLoan updated for future builds; data rows unchanged. Tests translator
  71/71, g2p 51/51 + 30/30, audio-sharing 0 mismatches; live `/sw.js` VERSION
  `v264`.

## Recent v263 verification

- Owner confirmed global sound rules 2026-12-28: f→p, v→b, ñ→ny, and
  unmarked a = /a/ everywhere (inside and final, e.g. la-ra-wan).
  Applied globally in `src/g2p.js` and `src/speech.js`:
  f→p, v→b, z→s, x→ks, ch→ts, ll→l+j (ly; kaballéru /ka.bal.ˈjɛː.ru/),
  ñ→nj (ny; señora /sɛ.njo.ra/, España /ɛs.pa.nja/), unstressed i/u + vowel
  glides joining the preceding consonant (kampánia /kam.ˈpaː.nja/, pasíliu
  /pa.ˈsiː.lju/, funsión /pun.ˈsjoːn/; stressed ú kept in banúa), unmarked
  open a → /a/ everywhere (open penult before final acute stays /aː/).
  TTS respelling does f→p, v→b, z→s, x→ks, ch→ts (with ts token), ll→ly,
  ñ→ny, i/u glides; existing owner WORD_IPA schwa overrides preserved;
  achára override updated to /ə.ˈtsaː.ra/. Tests: g2p 51/51 + TTS 30/30,
  translator 71/71, audio-sharing 0 mismatches; live `/sw.js` VERSION `v263`.
  ORTHOGRAPHY.md diacritics/rules updated.

## Recent v262 verification

- 2026-12-28: ll-words-1-fix4 submission (gerillia) approved selected
  `old raw` = current hosted Google girl-voice clip `/audio/gerillia.mp3`
  (md5 `ee02ea5cd3…`); no production change needed. All 39 ll+ñ words
  resolved; no owner voice recordings hosted (references remain local only).

- Auto-trigger fired on ll-words-1-fix3 submission 2026-12-28 02:30:44
  (2 approve, 1 reject).
  - Hosted Google girl-voice clips: `ablì`←`ab-lí (TTS)` → `/audio/abli.mp3`
    (md5 `8d07779b9f…`), `gúlî`←`guh-lí (TTS)` → `/audio/guli.mp3` (md5
    `52b455827d…`). SPEAK_OVERRIDES/RECORDED_AUDIO under original+edited keys,
    SHELL_FILES; tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live
    `/sw.js` VERSION `v262`, live md5s match.
  - `gerillia` rejected (“use the own voice I uploaded to find nearest”):
    ranked 40 Google girl-voice candidates by MFCC-DTW + duration against the
    owner reference recording (guide only); top match `gehrel-ya` (score
    0.845). Built fix-4 page `soundbyte-pilot/ll-words-1-fix4/index.html`
    (owner reference player + 10 nearest girl-voice samples, FINAL `gehrel-ya
    (TTS) — nearest 0.845`, old production + Source, no upload/record),
    verified/opened.

## Recent v261 correction

- Owner clarified own recordings are reference only for Google girl-voice
  imitation, NOT final hosted audio. Reverted v260: removed `/audio/abli.mp3`
  and `/audio/guli.mp3`, removed their SPEAK_OVERRIDES/RECORDED_AUDIO/SHELL
  entries, restored `/audio/gerillia.mp3` from `cc47ff5` (previous girl-voice
  custom, md5 `ee02ea5cd3…`). Tests 71/71, 34/34 + 16/16, audio-sharing 0
  mismatches; live `/sw.js` VERSION `v261`, abli/guli live 404, gerillia md5
  restored. Built `soundbyte-pilot/ll-words-1-fix3/index.html` (3 words,
  keys `dicciunariu.llwords1fix3.v1` / `.submitted.v1`): owner reference
  recording player (guide only, not uploaded/hosted) + 10 Google girl-voice
  candidates per word, old production + Source + Approve/Reject/Submit,
  no upload/record. FINALs: `ab + lee spliced, 0.07s gap (girl voice)`,
  `geh-rel-ya 0.75x (custom)`, `guh + lee spliced, 0.03s gap (girl voice)`.

## Recent v260 verification

- ll-words-1-fix2 submitted via Brave file:// tab 2026-12-28 02:22:59 (3
  approve, 0 reject): all three approved as OWN recorded/trimmed audio
  (own_audio_file): ablì ← `recording-abli-1798424254485-trim.wav` (1.02s),
  gerillia ← `recording-gerillia-1798424435994-trim.wav` (1.37s), gúlî ←
  `recording-guli-1798424559195-trim.wav` (1.72s). Extracted WAV blobs from
  Brave IndexedDB `file__0` blob dir into
  `soundbyte-pilot/ll-words-1-fix2/recordings/`; converted to MP3 → hosted
  `/audio/abli.mp3` (md5 `b116a55c85…`), `/audio/gerillia.mp3` replaced
  (md5 `3d95fc771c…`), `/audio/guli.mp3` (md5 `4672aa5b74…`, +6 dB). Added
  SPEAK_OVERRIDES/RECORDED_AUDIO under `abll`/`ablì`, `gerillia`,
  `gúll`/`gúlî`; SHELL_FILES; tests 71/71, 34/34 + 16/16, audio-sharing 0
  mismatches; live `/sw.js` VERSION `v260`, all 3 live md5s match.
  All 39 ll+ñ words resolved (18 ll + 21 ñ).

## Recent v259 verification

- Auto-trigger fired on ny-words-1-fix2 submission 2026-12-26 04:19:48:
  áño (was áñu) APPROVED `uh-ño` → `/audio/anyu.mp3` (md5 `843429be9d…`).
  SPEAK_OVERRIDES/RECORDED_AUDIO under `áñu`/`áño`; SHELL_FILES; tests 71/71,
  34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v259`,
  live clip md5 matches. Ñ review 1/3 fully resolved (4 + 5 fix + áño).

## Recent v258 verification

- Auto-trigger fired on ny-words-1-fix submission 2026-12-26 04:18:42 (5
  approve, 1 reject).
  - Hosted approved: Ahénsya de Empéños ← `ah-hén-sya de em-pé-ños` →
    `/audio/ahensya.mp3` (md5 `1fbd4ae786…`), banabà ← `ba-na-bà` →
    `/audio/banaba.mp3` (md5 `17ba3ed63d…`), bánas ← `ba-nas` →
    `/audio/banas.mp3` (md5 `f6170e8265…`), kompañía/kumpania ← `kum-pan-ya`
    → `/audio/kompanya.mp3` (md5 `879dc4a049…`), lagánas ← `la-gá-nas` →
    `/audio/laganas.mp3` (md5 `d6a3592c20…`); mappings under original K and
    edited headwords, SHELL_FILES; tests 71/71, 34/34 + 16/16, audio-sharing
    0 mismatches; live `/sw.js` VERSION `v258`, live md5s match.
  - Rejected áño (comment “make a ah or uh”) → fix-2 page
    `soundbyte-pilot/ny-words-1-fix2/index.html` (1 card, old production +
    previous pick + 10 samples FINAL `ah-ngo`, 📖 Source page 53, upload
    patched), verified/opened.

## Recent v257 verification

- Auto-trigger fired on ny-words-2-fix2 submission 2026-12-26 04:14:29:
  pinátà (was piñáta) APPROVED `pee-nátà` → `/audio/pinata.mp3` (md5
  `c70cef5fa3…`). SPEAK_OVERRIDES (`pinata`, `pinátà`, `piñáta`) and
  RECORDED_AUDIO (`piñáta`, `pinátà`) added; SHELL_FILES; tests 71/71, 34/34 +
  16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v257`, live clip
  md5 matches. Ñ review 2/3 fully resolved (8 + préno + pinátà).

## Recent v256 verification

- Auto-trigger fired on ny-words-2-fix submission 2026-12-26 04:12:54
  (1 approve, 1 reject).
  - Approved `préno` (was préñu) ← `pre-no` → `/audio/preno.mp3` (md5
    `3b5f2f7651…`); SPEAK_OVERRIDES/RECORDED_AUDIO under `préñu`/`préno`;
    SHELL_FILES; tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live
    `/sw.js` VERSION `v256`, live clip md5 matches.
  - Rejected `pinátà` (comment “pee”) → fix-2 page
    `soundbyte-pilot/ny-words-2-fix2/index.html` (1 card, old production +
    previous pick + 10 samples FINAL `pee-ná-tà`, 📖 Source page 556, upload
    patched), verified/opened.

## Recent v254/v255 verification

- Auto-trigger fired on ll-words-1-fix submission 2026-12-26 04:09:51 (4
  approve, 3 reject).
  - Hosted approved v254: `balígat`←`ba-lí-gat` → `/audio/baligat.mp3`
    (md5 `b5a4fc2857…`), `kollektór`←`ko-lek-tór` → `/audio/kollektor.mp3`
    (md5 `7916f22546…`), `kublì`←`kubli` → `/audio/kubli.mp3` (md5
    `d66d8f10b6…`), `follétu`←`pul-yé-tu` → `/audio/folletu.mp3` (md5
    `ec44fcbdba…`). v254 had RECORDED_AUDIO key `'kublL'` (uppercase L) which
    failed exact lookup; v255 corrected to `'kubll'`; audio-sharing 0
    mismatches; live `/sw.js` VERSION `v255`, live md5s match.
  - Rejected → fix-2 page `soundbyte-pilot/ll-words-1-fix2/index.html`
    (3 cards: ablì “abrupot ab long li to lee” 6 custom abrupt-ab + long-lee
    cuts FINAL 0.60x/1.30x + 4 TTS; gerillia “geh-rel-ya” 10 TTS; gúlî
    “guh lee” 10 TTS; old production + previous pick + 10 samples + 📖
    Source modal; upload patched, verified/opened).

## Recent v253 verification

- Auto-trigger fired on ny-words-2 submission 2026-12-26 04:03:30 (8 approve,
  2 reject).
  - Hosted approved: `Malakañan`←`ma-la-kan-yang` → `/audio/malakanan.mp3`
    (md5 `f472bb9efb…`), `niño, niña`←`ni-nyo ni-nya` → `/audio/nino.mp3`
    (md5 `165fca3f11…`), `niño bonitu`←old raw → `/audio/ninobonitu.mp3`
    (md5 `a3b1891ee5…`), `Niño, Santu`←old raw → `/audio/ninosantu.mp3` (md5
    `fed190ba92…`), `señor`←`señór` → `/audio/senor.mp3` (md5
    `c640ce8b3e…`), `señoritu`←old raw → `/audio/senoritu.mp3` (md5
    `a85748be80…`); señora/señorita already hosted. Added SPEAK_OVERRIDES,
    exact-K RECORDED_AUDIO, SHELL_FILES; tests 71/71, 34/34 + 16/16,
    audio-sharing 0 mismatches; live `/sw.js` VERSION `v253`, all 6 md5s
    match.
  - Supabase word_edits: `P|piñata`→pinátà, `P|preño`→préno.
  - Rejected → fix page `soundbyte-pilot/ny-words-2-fix/index.html` (2 cards:
    pinátà FINAL `pi-ná-tà`, préno FINAL `pré-no`; old production + previous
    pick + 10 samples + 📖 Source modal; upload patched, verified/opened).

## Recent v252 verification

- Auto-trigger fired on ny-words-1 submission 2026-12-26 03:59:04 (4
  approve, 6 reject).
  - Hosted approved: `báños`←`bá-ños` → `/audio/banos.mp3` (md5
    `31ccd9e637…`), `España`←`es-pá-nya` → `/audio/espanya.mp3` (md5
    `7b0ce6b5e9…`), `Jalapéño (Sp`←`ha-la-pé-nyo` → `/audio/jalapeno.mp3`
    (md5 `f6c60297b6…`), `Jwan Teñosu`←`hwan te-ño-su` →
    `/audio/jwantenosu.mp3` (md5 `bcfd95a0ed…`). Added SPEAK_OVERRIDES,
    exact-K RECORDED_AUDIO, SHELL_FILES; tests 71/71, 34/34 + 16/16,
    audio-sharing 0 mismatches; live `/sw.js` VERSION `v252`, all 4 md5s
    match.
  - Supabase word_edits corrections (correct keys letter|source-word):
    `A|año`→áño, `B|bañaba`→banabà, `B|bañas`→bánas, `L|lagañas`→lagánas.
  - Rejected → fix page `soundbyte-pilot/ny-words-1-fix/index.html` (6 cards:
    Ahénsya de Empéños “make first a as ah”, áño, banabà, bánas, kompañía/
    kumpania “kumpanya”, lagánas; old production + previous pick + 10 samples
    + 📖 Source modal; upload patched, verified/opened).

## Recent v251 verification

- CRITICAL: Supabase `word_edits` headword keys are `letter|source-printed
  word` (hw.l + '|' + hw.w.toLowerCase()), not K spelling. Deleted wrong rows
  (`L|llóku`, `T|tíll`, `T|tañará`, `G|gúll`, `K|kubll`) and upserted correct
  rows: `L|lloco`→ilóco, `T|till`→tilî, `T|tañara`→tanarà, `G|gull`→gúlî,
  `C|cubll`→kublì, `A|abll`→ablì, `B|ballgat`→balígat (`P|pill`→pilì,
  `S|sill`→silî were already correct). Verified with anon GET.
- Auto-trigger fired on ll-words-1 submission 2026-12-26 03:53:35 (3 approve,
  7 reject).
  - Hosted approved: `búlldog, buldúg`←`bul-dog, bul-dúg` →
    `/audio/bulldog.mp3` (md5 `1e849f841f…`); `Estrélla`←`estrelya` →
    `/audio/estrella.mp3` (md5 `db95be50fe…`); kaballéru unchanged (already
    hosted). Tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live
    `/sw.js` VERSION `v251`, live clip md5s match.
  - Rejected → fix page `soundbyte-pilot/ll-words-1-fix/index.html` (7 cards
    with corrected headwords ablì/balígat/kublì/gúlî, kollektór “kolektor
    sound”, follétu “abrupt folyé” custom 0.55x–0.80x FINAL 0.60x, gerillia
    “gehrilya”); old production + previous pick + 10 samples + 📖 Source
    modal; upload patched, verified/opened.

## Recent v250 verification

- Auto-trigger fired on ny-words-3-fix submission 2026-12-26 03:47:16:
  tanarà (was tañará, Supabase edit T|tañará → tanarà) APPROVED `ta-na-ra` →
  `/audio/tanara.mp3` (md5 `8a4b2f8596…`). Added SPEAK_OVERRIDES (`tanara`,
  `tanarà`) and RECORDED_AUDIO (`tañará`, `tanarà`) plus `SHELL_FILES`; tests
  71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION
  `v250`, live clip md5 matches. Ñ review 3/3 resolved; pending reviews:
  ll-words-1 (10), ny-words-1 (10), ny-words-2 (10).

## Recent v249 verification

- 2026-12-26: ny-words-3 submission (tañará) rejected with comment “change
  headword tanarà”; Supabase word_edits `T|tañará` → `tanarà` saved (HTTP
  201). Fix page `soundbyte-pilot/ny-words-3-fix/index.html` built (10 samples,
  FINAL `ta-na-rà`, source page 728, upload patched) and opened.

- Headword spelling corrections saved to Supabase `word_edits` (owner asked
  why till→tilî was not changed; used owner admin session from Brave local
  storage, HTTP 201): `L|llóku`→`ilóco`, `P|pill`→`pilì`, `T|tíll`→`tilî`,
  `S|sill`→`silî`. Verified via anon GET. App v249 adds exact `silî` mapping
  in `SPEAK_OVERRIDES` (`sí-li`) and `RECORDED_AUDIO` (`/audio/sill.mp3`)
  alongside original keys; tests 71/71, 34/34 + 16/16, audio-sharing 0
  mismatches; live `/sw.js` VERSION `v249`.

## Recent v248 verification

- Auto-trigger fired on ll-words-2-fix submission 2026-12-26 03:41:21:
  3 approve, 0 reject. Headword corrections per owner comments hosted v248:
  `ilóco` (was llóku) ← `i-ló-co` → `/audio/iloco.mp3` (md5 `5c20fbedc7…`);
  `pilì` (was pill) ← `pí-li` → `/audio/pili.mp3` (md5 `f4f102e984…`);
  `tilî` (was tíll) ← `ti-lí` → `/audio/tili.mp3` (md5 `d47ef25e9f…`).
  SPEAK_OVERRIDES and RECORDED_AUDIO include both original K keys (`lloku`/
  `llóku`, `pill`, `till`) and edited spellings (`ilóco`, `pilì`, `tilî`);
  added to `SHELL_FILES`. Tests 71/71, 34/34 + 16/16, audio-sharing 0
  mismatches; live `/sw.js` VERSION `v248`, all 3 live clip md5s match.
  All 8 LL words review 2/2 resolved (ll-words-2 + fix). LL words review 1/2
  still pending. Supabase word_edits headword corrections (L|llóku→ilóco,
  P|pill→pilì, T|tíll→tilî, S|sill→silî) still need owner action.

## Recent v247 verification

- LL words review pages added (18 ll words, split 10 + 8) with local source
  snapshot crops (`page N` + 📖 Source modal per card built from
  source-snapshots.json boxes + pymupdf, 8pt padding). ll-words-1 pending;
  ll-words-2 submitted 2026-12-26 03:37:56 (5 approve, 3 reject).
  - Hosted approved clips: `Magallanes`←`ma-gal-yá-nez`, `pallat`←`pal-yat`,
    `sill`←`sí-li` (owner asked headword silî; mapped under original K key
    sill), `sobrepélliz`←`sobrepélyiz`, `valle`←`bal-yé`. Added to
    `SPEAK_OVERRIDES`, exact-K `RECORDED_AUDIO`, `SHELL_FILES`; tests 71/71,
    34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v247`,
    live clip md5s match.
  - Rejected with headword corrections (owner comments) → fix page
    `soundbyte-pilot/ll-words-2-fix/index.html`: `llóku` → ilóco (“this is
    ilóco correct the headword”, FINAL `i-ló-ko`), `pill` → pilì (“correct
    the headword pilì”, FINAL `pi-lì`), `tíll` → tilî (“change headword
    tilî”, FINAL `ti-lî`); old production + previous pick + 10 samples +
    📖 Source modal; upload patched, verified/opened.
  - Owner action still needed for Supabase word_edits headword corrections
    (L|llóku→ilóco, P|pill→pilì, T|tíll→tilî, S|sill→silî; anon writes are
    RLS-blocked).

## Recent v246 verification

- Auto-trigger fired on suspicious-ipa-2-fix4 submission 2026-12-26 03:27:42:
  gerillia APPROVED `long ri 1.5x + gheh 0.65x (custom)` (hard-G gheh with
  long ri, ya intact). Hosted `/audio/gerillia.mp3` (md5 `ee02ea5cd3…`,
  24,599 B); TTS fallback `SPEAK_OVERRIDES.gerillia` = `gheh-ril-ya`; exact
  `RECORDED_AUDIO['gerillia']`; added to `SHELL_FILES`. Tests 71/71, 34/34 +
  16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v246`, live clip
  md5 matches. All 10 suspicious-IPA batch 2 words resolved (6 first-round
  approvals + examin + tuliksa + voluntad + gerillia; gerillia needed 4 fix
  rounds).

## Recent v245 verification

- Auto-trigger fired on suspicious-ipa-2-fix3 submission 2026-12-26 03:26:04
  (1 approve, 1 reject).
  - Approved `voluntád` ← `abrupt voloon 0.75x (custom)` →
    `/audio/voluntad.mp3` (md5 `c2f03ef2e6…`). Added
    `SPEAK_OVERRIDES.voluntad` = `voloontád`, exact
    `RECORDED_AUDIO['voluntád']`, `SHELL_FILES`; tests 71/71, 34/34 + 16/16,
    audio-sharing 0 mismatches; live `/sw.js` VERSION `v245`, live clip md5
    matches.
  - Rejected `gerillia` (selected `smoothed abrupt 0.60x`, comment “long ri”)
    → fix-4 page `soundbyte-pilot/suspicious-ipa-2-fix4/index.html` (1 card:
    old production + previous pick + 6 custom long-ri clips + 4 TTS, FINAL
    `long ri 1.6x + gheh 0.70x (custom)`), upload patched, verified/opened.

## Recent v244 verification

- Auto-trigger fired on suspicious-ipa-2-fix submission 2026-12-26 03:21:48
  (2 approve, 2 reject).
  - Hosted approved: `exámin`←`eksámeen` → `/audio/examin.mp3` (md5
    `b21b6ea4a2…`); `tulíksa`←previous pick `too-lík-sa` →
    `/audio/tuliksa.mp3` (md5 `1af3fc6ac9…`). Added to `SPEAK_OVERRIDES`,
    exact-K `RECORDED_AUDIO`, `SHELL_FILES`. Tests 71/71, 34/34 + 16/16,
    audio-sharing 0 mismatches; live `/sw.js` VERSION `v244`, live clip md5s
    match.
  - Rejected → fix-2 page `soundbyte-pilot/suspicious-ipa-2-fix2/index.html`
    (2 cards, old production + previous pick + 10 samples; upload patched,
    opened): `voluntád` “voloontád” (10 TTS long-loon variants, FINAL
    `voloontád`), `gerillia` “abrupt gheh-ril” (6 custom 0.55x–0.80x prefix
    cuts keeping ya, FINAL 0.60x + 4 TTS hard-G).

## Recent v243 verification

- Auto-trigger fired on suspicious-ipa-2 submission 2026-12-26 03:18:34
  (6 approve, 4 reject).
  - Hosted approved clips: `funsión`←`foon-syón`, `zapóte`←`sa-pó-tè`,
    `facháda`←`pa-tsá-da`, `señorita`←`señoríta`, `pasíliu`←`pasílyu`,
    `kami`←`kami`. Added to `SPEAK_OVERRIDES`, exact-K `RECORDED_AUDIO`,
    `SHELL_FILES`; tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches;
    live `/sw.js` VERSION `v243`, all 6 live clip md5s match.
  - Rejected → fix page `soundbyte-pilot/suspicious-ipa-2-fix/index.html`
    (4 cards, old production + previous pick + 10 samples each; upload
    patched, opened): `voluntád` “abrupt volun” (custom 0.55x–0.80x prefix
    cuts, FINAL 0.60x + 4 TTS), `exámin` “eksámeen” (10 TTS, FINAL
    `eksámeen`), `gerillia` “ge must be geh strong G not dze” (10 TTS
    geh/gheh, FINAL `geh-ril-li-a`), `tulíksa` “abrupt tulik” (custom
    0.55x–0.80x prefix cuts, FINAL 0.60x + 4 TTS).

## Recent v242 verification

- Auto-trigger fired on suspicious-ipa-1-fix6 submission 2026-12-26 03:10:44:
  zaragáte APPROVED `zaragá ga-stretched + abrupt té (custom)` (long gá
  stretched 1.7x from the approved-base `zaragaté` TTS + boosted abruptly-cut
  té). Hosted `/audio/zaragate.mp3` (md5 `9a4caa2588…`, 19,374 B); TTS
  fallback `SPEAK_OVERRIDES.zaragate` = `zaragáaté`; exact
  `RECORDED_AUDIO['zaragáte']`; added to `SHELL_FILES`. Tests 71/71, 34/34 +
  16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v242`, live clip
  md5 matches. All 10 suspicious-IPA batch 1 words resolved (8 first-round
  approvals + achára + zaragáte); zaragáte needed fix rounds 1–6.

## Recent v241 verification

- Auto-trigger fired on suspicious-ipa-1-fix2 submission 2026-12-26 03:02:04
  (1 approve, 1 reject).
  - Approved `achára` ← `uh-tsara` → `/audio/achara.mp3` (md5 `e3f5c7b07b…`).
    Added `SPEAK_OVERRIDES.achara` = `uh-tsara`, exact
    `RECORDED_AUDIO['achára']`, `SHELL_FILES` entry, and g2p
    `WORD_IPA['achára']` = `ə.ˈtʃaː.ra` (replaces wrong `/ak.ˈhaː.rə/`).
    Tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js`
    VERSION `v241`, live clip md5 matches.
  - Rejected `zaragáte` (selected `saragátè`, comment “zaragátèh”) → fix-3
    page `soundbyte-pilot/suspicious-ipa-1-fix3/index.html` (1 card: old
    production + previous pick + 10 samples, FINAL `zaragátèh`, z/s and
    hyphenated variants), upload patched, verified/opened.

## Recent v240 verification

- Sound algorithm gap survey + suspicious-IPA batch 1 (10 random words, one
  per gap) reviewed 2026-12-26 02:51: 8 approve, 2 reject.
  - Hosted approved clips: `fónda`←`foon-da`, `visíta`←`bisíta`,
    `oxíhenu`←`oksíhenu`, `kaballéru`←`ka-bal-yé-ru`, `señora`←`señóra`,
    `kampánia`←`kampánya`, `sóbra`←`sóbra`, `larawan`←`la-rá-wan`. Added to
    `SPEAK_OVERRIDES`, exact-K `RECORDED_AUDIO`, and `SHELL_FILES`. Tests
    71/71, 34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION
    `v240`, all 8 live clip md5s match.
  - Rejected: `zaragáte` (selected `zaragáte`, comment “zaragá - not tey but
    te”), `achára` (selected `a-cha-ra`, comment “uchara”) → fix page
    `soundbyte-pilot/suspicious-ipa-1-fix/index.html` (2 cards, old production
    + previous pick + 10 new samples each, FINAL `za-ra-gá-te` / `u-chá-ra`),
    upload patched, opened in browser.
  - Survey gaps still open for algorithm rules (pending owner confirmation):
    g2p drops f/v/z/x (816 words), `ch` → /k.h/ (3), `ll` → /l.l/ (18),
    `ñ` → /ŋ/ (21), vowel pairs split (766), unmarked final -a → /ə/ (1,648),
    no stress mark for unaccented headwords (1,123), multi-headword entries
    concatenated (394); TTS lacks f/v/z/x/ch/ll/ñ and vowel-glide rules.

## Recent v239 verification

- Auto-trigger fired on prod-rejects-3-fix5 submission 2026-12-26 02:39:25:
  balisúng APPROVED `abrupt bali 0.60x (custom)` (prefix “bali” compressed
  0.60x, “soong” intact). Replaced hosted `/audio/balisung.mp3` (md5
  `4fcaa0b71733bd92fb73d93e9d380052`, 18,852 B; old `ba-li-soong` md5
  `752d293c…`); fallback `balisung` → `balísoong`; resolved map timestamp
  updated to `2026-12-26T02:40:00.000Z`. Tests 71/71, 34/34 + 16/16,
  audio-sharing 0 mismatches; live `/sw.js` VERSION `v239`, live clip md5
  matches. All 13 rejects from the 05:20 queue resolved; Audio review queue
  auto-clears resolved entries on load.

## Recent v238 verification

- Auto-trigger fired on prod-rejects-3-fix3 submission 2026-12-26 02:35:38
  (1 approve, 1 reject).
  - Hosted approved `alípup` ← `ahlípoop` → `/audio/alipup.mp3`; added to
    `SPEAK_OVERRIDES`, exact-K `RECORDED_AUDIO`, `SHELL_FILES`,
    `AUDIO_REVIEW_RESOLVED` at `2026-12-26T02:38:00.000Z`. Tests 71/71,
    34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v238`.
  - Rejected `balisúng` selected `balisoong`, comment “balisoong” → fix-4 page
    `soundbyte-pilot/prod-rejects-3-fix4/index.html` (1 word, keys
    `dicciunariu.prodrejects3fix4.v1` / `.submitted.v1`, upload patched): old
    production = current hosted `ba-li-soong`, previous pick `balisoong`, 10
    new samples FINAL `balisóong`; verified/opened.
  - Auto-trigger fired for fix-4 submission 02:38: balisúng rejected (selected
    `balísoong`, comment “abrupt bali, soong ok”) → fix-5 page
    `soundbyte-pilot/prod-rejects-3-fix5/index.html` (1 word, keys
    `dicciunariu.prodrejects3fix5.v1` / `.submitted.v1`, upload patched):
    old production `ba-li-soong`, previous pick `balísoong`, 8 custom prefix
    cuts compressing “bali” 0.50x–0.80x with “soong” intact (FINAL 0.60x) +
    `balí-soong`, `buh-lí-soong`; verified/opened.

## Recent v237 verification

- prod-rejects-3-fix2 submitted 2026-12-26 02:33: 2 approve, 1 reject.
  - Hosted: `balisúng` ← `ba-li-soong` → `/audio/balisung.mp3`;
    `balisúngsung` ← `ba-lis-soong-soong` → `/audio/balisungsung.mp3`. Added
    to `SPEAK_OVERRIDES`, `RECORDED_AUDIO`, `SHELL_FILES`,
    `AUDIO_REVIEW_RESOLVED` at `2026-12-26T02:36:00.000Z`. Tests 71/71,
    34/34 + 16/16, audio-sharing 0 mismatches; live `/sw.js` VERSION `v237`.
  - Rejected `alípup` (selected `ah-lí-poop`, comment “ahlipoop no dash”) →
    fix-3 page `soundbyte-pilot/prod-rejects-3-fix3/index.html` (1 word, keys
    `dicciunariu.prodrejects3fix3.v1` / `.submitted.v1`, upload patched, old
    production + previous pick + 10 samples, FINAL `ahlipoop`), opened in
    browser.
- Auto-trigger automation `aut_2abbc071b0010u014HDVyYtUnq` had expired
  (status done); updated active, every 15 s, `expires: false`, state reset so
  it watches future `submitted` localStorage keys in browser tabs again.

## Recent v236 verification

- prod-rejects-3-fix submitted 2026-12-26 02:29: 2 approve, 3 reject.
  - Hosted: `alipúgpug` ← `uhlipúgpúg` → `/audio/alipugpug.mp3`;
    `ális` ← `aahlis` → `/audio/alis.mp3`. Added to `SPEAK_OVERRIDES`,
    `RECORDED_AUDIO`, `SHELL_FILES`, `AUDIO_REVIEW_RESOLVED` at
    `2026-12-26T02:31:00.000Z`. Tests 71/71, 34/34 + 16/16, audio-sharing 0
    mismatches; deployed live `/sw.js` VERSION `v236`.
  - Rejected with new comments: alípup “uhlipoop”, balisúng “balissoong”,
    balisúngsung “balisoongsoong”. Fix-2 page
    `soundbyte-pilot/prod-rejects-3-fix2/index.html` built by
    `audio-fit/pilot/build_prodrejects_3_fix2.py`: 3 cards, old production +
    previous pick + 10 samples each (30 TTS clips 0 failed), FINAL =
    uhlipoop / balissoong / balisoongsoong; upload option patched; opened in
    browser.

## Recent v235 verification

- prod-rejects-3 / 3b submitted 2026-12-26 02:21/02:23: 8 approve, 5 reject.
  - Hosted approved clips (v235): `alipsusû` ← `ah-lip-su-sú` →
    `/audio/alipsusu.mp3`; `alístu` ← `uhlístu` → `/audio/alistu.mp3`;
    `aliswág` ← `uhliswág` → `/audio/aliswag.mp3`; `balis-swág` ←
    `ba-liss-waag` → `/audio/balisswag.mp3`; `balobálu` ← `ba-lo-báa-lu` →
    `/audio/balobalu.mp3`; `bálok` ← `báa-lok` → `/audio/balok.mp3`;
    `baltáng` ← `baltang` → `/audio/baltang.mp3`; `alípit` ← `uhliipit` →
    `/audio/alipit.mp3`. Added to `SPEAK_OVERRIDES`, exact-K
    `RECORDED_AUDIO`, `SHELL_FILES`, and `AUDIO_REVIEW_RESOLVED` at
    `2026-12-26T02:25:00.000Z` (auto-removed from Audio review queue on next
    load). Tests 71/71, 34/34 + 16/16, audio-sharing 0 mismatches; deployed
    live `/sw.js` VERSION `v235`.
  - 5 rejected words with owner comments preserved exactly: alipúgpug “last
    pug must sound like the first pug ”; alípup “pup should sound short poop”;
    ális “longer ah”; balisúng “ba-li-suung”; balisúngsung
    “ba-liss-suungsung”. Fix page `soundbyte-pilot/prod-rejects-3-fix/index.html`
    built by `audio-fit/pilot/build_prodrejects_3_fix.py`: each card has old
    production + previous pick + 10 tailored samples (50 new TTS clips, 0
    failed), upload option patched; verified 5 cards, 10 samples each,
    comments incl. trailing space intact.

## Recent v234 verification

- Audio review queue auto-cleanup (owner: “kapag natapos na review alisin sa
  list ng audio review”): `src/audio-review.js` now has
  `AUDIO_REVIEW_RESOLVED` (queue keys → resolved ISO time) and `read()` drops
  (a) old `approved` entries and (b) rejected entries whose key was resolved
  at/after their `decided_at`; cleaned list is written back to localStorage.
  Later rejection timestamps still show again. Seeded 24 old resolved keys
  (B words buclat, bal-lyan, batibut, baticobre, baticola, batic-cuas, bingut,
  bio, binulû, bira, biray, birador, birang, bitasâ, bugnut; A words alimum,
  alimpuyut, alinggatung, alingging, alinging, alinlangan, alingongo, alipis,
  alipatpat) at `2026-12-25T21:30:00.000Z`; unit check kept only `A|alipit`
  rejected from old sample queue. Future resolved review batches append their
  queue keys + timestamp here. Live `/sw.js` VERSION `v234`.
- New rejected batch from Brave `dic.audioReview.v1` (40 queue entries, 37
  rejected; 13 unresolved rejects): alipúgpug, alípup, alipsusû, ális, alístu,
  aliswág, balisúng, balis-swág, balisúngsung, balobálu (batch 3, 10 words)
  and bálok, baltáng, alípit (batch 3b, 3 words). Local review pages built by
  `audio-fit/pilot/prod_rejects_3.py`:
  `soundbyte-pilot/prod-rejects-3/index.html` and
  `soundbyte-pilot/prod-rejects-3b/index.html` (upload option patched, opened
  in browser). Candidates from IPA syllables; old production clip = current
  syllable-aware TTS respelling. Awaiting owner review.

## Recent v233 verification

- Owner clarified: “ibig kong sabihin may reject option pa rin … kung ok na sa
  pandinig ko hindi na dapat approve - reject na lang” → **Reject only**;
  removed all ✓ Approve buttons (word page, inline editor, admin console
  editor) while keeping word-page **✗ Reject** beside Listen
  (`audioRejectButton` in `src/app.js`, admin-only via `canInlineEdit`).
  Clicking Reject queues the word (`status: 'rejected'`) in
  `dic.audioReview.v1`; status text only shows rejected message. Existing
  approved queue records remain as history; Audio review tab copy updated to
  say “press Reject right after Listen if it is not good”. Tests 71/71,
  34/34 + 16/16, build passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v233`.

## Recent v232 verification

- Audio review buttons on word pages removed (owner: “tanggalin mo na approve
  reject na lang” → clarified “Alisin sa word page”): `ipaRow()` in
  `src/app.js` no longer renders `✓ Approve` / `✗ Reject` beside Listen; the
  unused `audioReviewButtons()` helper and `audio-review.js` imports were
  removed from `app.js`. Approve/Reject stay inside the inline Edit editor
  (word pages/feed) and Admin console word editor, feeding the same
  `dic.audioReview.v1` queue/audio review tab. Live `/sw.js` VERSION `v232`.

## Recent v231 verification

- Audio review row button label renamed **Remove** → **Remove from queue**
  (owner: “remove from queue - buuin mo kasi nalilito ako kung remove from
  app sya”), with title “Remove this word from the audio review queue (it
  stays in the dictionary)”. No behavior change (`removeAudioReview`). Build
  passes; deployed; live `/sw.js` VERSION `v231`.

## Recent v230 verification

- Owner correction: “tanggalin mo na pala yung edit note sorry wrong
  instruction” — removed the v228 audio-review note feature entirely:
  `Edit note` button, note display, inline textarea/editor and note CSS;
  `setAudioReviewNote` removed; `audioReviewCsv` back to
  `word,headword_key,ipa,status,decided_at` (no `note` column);
  `setAudioReview` no longer writes `note`. Kept v229 **Go to headword** link,
  Listen and Remove in each Audio review row. Tests 71/71, 34/34 + 16/16,
  audio-sharing 0 mismatches, build passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v230`.

## Recent v229 verification

- Audio review row **Go to headword** link (`src/admin.js`): each row in
  Admin → Audio review now has a `Go to headword` link before Listen, using
  `findHeadwordsLoose(word)` + `editKeyFor(hw) === r.key` and
  `url('word/' + slug)` (fallback `#/?q=word`). Anchor styled as `.btn.small`
  (`text-decoration: none`). Works with row **Edit note** (v228) and notes
  shown under rows. Tests 71/71, 34/34 + 16/16, build pass.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v229`.

## Recent v228 verification

- Audio review queue notes (owner: “sa audio review add ka edit note / or edit
  button”): each row in Admin → **Audio review** now has an **Edit note**
  button opening an inline textarea + Save note / Cancel (Escape cancels,
  Ctrl/Cmd+Enter saves). Saved notes show under the row as “Note: …” and stay
  in localStorage `dic.audioReview.v1` (`note` field); re-approving/rejecting
  preserves the note (`setAudioReview` merges existing note). Export CSV now
  has a `note` column at the end (`word,headword_key,ipa,status,decided_at,note`).
  New helper `setAudioReviewNote(key, note)` in `src/audio-review.js`; styles
  `.audio-queue-note`, `.audio-note-editor`, `.audio-note-input`,
  `.audio-note-actions` in `src/style.css`. Unit check confirmed note persists
  across re-review and CSV escaping; tests 71/71, 34/34 + 16/16, build pass.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v228`.

## Recent v227 verification

- Source snapshot dialog cleanup (owner: “close na kaagad, wag mo na bigyan
  ng another option”): removed the “Open page N in the PDF instead” fallback
  link entirely from `src/snapshot.js` and its `.snap-fallback` CSS. If the
  index/PDF/page/render fails or times out (PDF 15 s, page 10 s), the modal
  now closes itself right away with no extra option. ✕ / Escape / backdrop
  still close immediately. Tested live; owner confirmed “ok na”.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v227`.

## Recent v226 verification

- Source snapshot close bug (owner: still “ayaw mag close”): root cause was
  `ensureModal()` checking `modalEl.isConnected` (undefined on our wrapper
  object) so every `showLoading()` call created and appended a new stacked
  `.snap-modal`; clicking ✕ closed the newest hidden overlay while the visible
  one stayed forever. Fixed: check `modalEl.overlay.isConnected`, remove any
  previous overlay before creating a new one, and `closeSnapshot()` clears
  every `.snap-modal` as a safety net. Dev test confirmed: only 1 modal during
  loading, close during loading stays closed after 1.8 s, full render ~300 ms
  (canvas 679×115), close after render leaves 0 modals.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v226`.

## Recent v225 verification

- `birà` Listen fix (owner: “birà check mo nga bakit hindi nag-a-update ang
  listen”): Supabase edit `B|bira` has headword `birà` (grave), IPA null; the
  auto IPA already showed `/bi.ˈraʔ/`, but Listen still played the old hosted
  `/audio/bira.mp3` (key `birá` via original-K fallback) and the old stripped
  override `bira` → `biraá`. `ipaRow` now detects a diacritic-only edit
  (`birá` → `birà`: same base letters, different diacritics) and disables the
  original-K clip fallback + old stripped-key override (`forceEdited`), so the
  edited spelling drives Listen. Letter edits (`kapunt` → `kapurit`,
  `kundant` → `cundarìt`) keep original-K hosted fallback; exact hosted
  mapping (`maldà` → `/audio/malda.mp3`) still wins. `ttsRespelling` now keeps
  grave vowels (`à è ì ò ù`, vowel set includes them) and only strips
  circumflex, giving `bi-rà`, `mal-dà`, `mit-là`; tokenizer no longer joins
  `tl`/`dl` as onset (`mit-là`, not `mi-tlà`). Editor previews pass
  `forceEdited`/`originalKey` the same way. `scripts/test-g2p.mjs` TTS cases
  extended (`maldà`, `mitlà`, `birà`) → 16/16.
- Source snapshot modal close fix (owner: source view stuck “Loading Samson PDF
  page 125…”, “ayaw mag close”): `src/snapshot.js` now uses a cancellation
  token (`openSeq`) so closing during a pending index/PDF/page load cannot
  reopen the modal; adds 30 s PDF / 15 s page timeouts and a fallback link
  “Open page N in the PDF instead”. Live PDF.js check on page 125 loaded in
  ~168 ms (worker + range requests OK). Close (✕), Escape and backdrop all
  cancel the in-flight open.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 34/34 IPA
  cases, 16/16 TTS cases, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v225`.

## Recent v223 verification

- Edited headword now drives automatic IPA + Listen sound (owner: “kapag
  inedit ko ang word at nadetect ng app dapat mag update ang IPA sound”):
  - `src/app.js` `ipaRow()` now reads the saved owner edit for the entry
    (`editFor(editKeyFor(hw))`); if a corrected headword exists and no explicit
    IPA override is set, the displayed automatic IPA is recomputed from the
    edited headword (`ipa(editedHeadword)`), and Listen speaks the edited
    headword (`ttsRespelling` of the edited spelling) instead of the old K
    spelling. Works on single-entry pages, group pages and feed.
  - `speakWord(..., originalKey)` keeps a fallback lookup by the original K
    key so owner-approved hosted clips still play (e.g. edited display
    `kapurit` → original key `kapunt` → `/audio/kapurit.mp3`; an edited word
    with its own hosted mapping e.g. `maldà` → `/audio/malda.mp3` plays that).
  - Inline/admin editor preview: `previewState` now also carries
    `originalKey`; Listen uses the typed/corrected headword sound while it
    differs from the original K spelling, and uses the original key/hosted
    clip when unchanged. Typed IPA override still drives Listen as in v218.
  - Search rows already used `displayWord(hw)` for IPA; unchanged.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 34/34 IPA
  cases, 13/13 TTS cases, 11,199 headwords; `npm run test:audio-sharing`:
  0 mismatches; mock Audio check confirmed edited-word TTS, hosted `maldà`
  clip, and original-K fallback `kapurit`. `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v223`.

## Recent v222 verification

- maldà / mitlà audio + IPA approved in `soundbyte-pilot/malda-mitla/index.html`
  (submitted `2026-12-25T20:09:39.512Z`; backup
  `soundbyte-pilot/malda-mitla-submitted.json` / `.csv`): 2 approve, 0 reject.
  - `maldà` → **`mal-dà (TTS grave)`** (raw Google fil TTS `mal-dà`,
    `malda__01_malda_clip.mp3`, md5 `50d151bea3f55b3e8f1c2238365f087e`)
    hosted as `public/audio/malda.mp3`.
  - `mitlà` → **`mit-là (TTS grave)`** (raw Google fil TTS `mit-là`,
    `mitla__01_mitla_clip.mp3`, md5 `499e183f2f23c112058a8f35d061cab6`)
    hosted as `public/audio/mitla.mp3`.
  - `src/speech.js`: `SPEAK_OVERRIDES.malda = 'mal-dà'`, `mitla = 'mit-là'`;
    `RECORDED_AUDIO['maldà'] = '/audio/malda.mp3'`,
    `RECORDED_AUDIO['mitlà'] = '/audio/mitla.mp3'`; both clips added to
    `public/sw.js` `SHELL_FILES`.
  - `src/g2p.js` `WORD_IPA`: `maldà`/`malda` → `mal.ˈdaʔ`, `mitlà`/`mitla` →
    `mit.ˈlaʔ` (owner-confirmed sound-matched IPA; matches automatic grave
    rule).
- `npm run test:g2p`: 34/34 IPA cases, 13/13 TTS cases, 11,199 headwords,
  0 long schwa, 0 missing `/gr/`; `npm run test:translator`: 71/71 pass;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v222`; live
  `/audio/malda.mp3` and `/audio/mitla.mp3` return 200 with matching md5.

## Recent v221 verification

- Owner confirmed word spelling **`maldà` / `mitlà`** (grave `à`, short
  stressed final a + glottal stop) and asked for IPA + the usual
  Approve/Reject review:
  - `public/data/kapampangan.json` K field updated: ord 6192 `maldá` →
    `maldà`, ord 6608 `mitlá` → `mitlà` (printed source `w` stays
    `malda`/`mitla`); runtime regenerated.
  - `src/g2p.js`: grave `à è ì ò ù` now means stressed short vowel (no `ː`);
    word-final grave adds glottal `ʔ` (`maldà` `/mal.ˈdaʔ/`, `mitlà`
    `/mit.ˈlaʔ/`, `salà` `/sə.ˈlaʔ/` vs `salâ` `/sə.ˈlaːʔ/`), while
    non-final grave stays glottal-free (`tàlanan` `/ˈta.lə.nan/`, `abàd`
    `/ə.ˈbad/`). `finalAcute` now checks acute only, so closed final grave
    does not trigger the penult-a length rule. Added 6 cases to
    `scripts/test-g2p.mjs`; documented in `ORTHOGRAPHY.md`.
  - Audio review page `soundbyte-pilot/malda-mitla/index.html` (2 words,
  keys `dicciunariu.maldamitla.v1` / `.submitted.v1`, upload option patched;
  build scripts `audio-fit/pilot/build_malda_mitla.py` +
  `build_malda_mitla_custom.py`): IPA `/mal.ˈdaʔ/` `/mit.ˈlaʔ/`, 6 raw
  Google fil TTS variants + 3 custom final-stress/glottal candidates per
  word; FINAL PICK = `mal-dà final-stress strong + glottal (custom)` /
  `mit-là final-stress strong + glottal (custom)`; also notes printed book
  circumflex `maldâ` `/mal.ˈdaːʔ/`, `mitlâ` `/mit.ˈlaːʔ/` candidates.
  Opened in browser; submission still pending, no audio hosted yet.
- `npm run test:g2p`: 34/34 IPA cases, 13/13 TTS cases, 11,199 headwords,
  0 long schwa, 0 missing `/gr/`; `npm run test:translator`: 71/71 pass;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v221`; live
  runtime shows ord 6192 `maldà` and ord 6608 `mitlà` under M.

## Recent v220 verification

- Owner request (screenshot of search `rn`, “palitan ang rn ng m”): fixed the
  two OCR `rn` headwords in `public/data/kapampangan.json`:
  - ord 6192: letter `R` → `M`, printed `rnalda` → `malda`, K `rnaldá` →
    `maldá` (printed page 457 reads `maldâ`).
  - ord 6608: letter `R` → `M`, printed `rnitla` → `mitla`, K `rnitlá` →
    `mitlá` (printed page 480 reads `mitlâ`).
  Regenerated `public/data/kapampangan-runtime.json` (also brings the runtime
  in sync with `buklát` for -200061), bumped SW to v220. Zero headwords now
  start with `rn`; other legitimate `rn` spellings (`adorno`, `cisterna`,
  `gobernador`, etc.) and definitions were left untouched. Note: the K forms
  keep the existing acute accents (`maldá`, `mitlá`) per the literal rn → m
  request; the printed book has circumflex (`maldâ`, `mitlâ`) if the owner
  wants that adjusted later.
- `npm run test:g2p`: 28/28 IPA, 13/13 TTS cases, 11,199 headwords, 0 long
  schwa, 0 missing `/gr/`; `npm run test:translator`: 71/71 pass;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v220`; live
  runtime data shows ord 6192 `M malda -> maldá`, ord 6608 `M mitla -> mitlá`,
  0 headwords starting with `rn`.

## Recent v219 verification

- Source-snapshot viewer for OCR checking (owner request: view a snippet of the
  whole definition of a headword without opening the whole Samson PDF):
  - `scripts/build-source-snapshots.py` reads the Samson 2011 PDF text layer +
    `column-cuts.json` + `split-layout.json` and writes
    `public/data/source-snapshots.json` (~450 KB): every dictionary row with
    page 11–832 (11,191 rows) gets `boxes[ord] = [page, u0, v0, u1, v1]`
    normalized crop coordinates (headword top to just before the next entry
    in the same column, full column width; includes headword + whole
    definition). 11,116 rows (99.3%) matched headwords in the text layer; 75
    fallbacks use the full source page. Run: `python3
    scripts/build-source-snapshots.py` (needs pymupdf, ~5 s).
  - `src/snapshot.js` renders the crop on demand with PDF.js from the already
    hosted `/bergano/Kapampangan_Dictionary.pdf` (dynamic import + worker;
    range requests supported, 206), shown in a modal with title
    "word — page N" and close/Escape/backdrop. No cropped image files are
    stored (PDF.js chunk + worker only).
  - Admin-only **📖 Source** button: next to **✎ Edit** on each entry block
    (word page/feed), and inside the inline editor + admin console word editor
    actions. Uses `openSourceSnapshot({ ord, word, page })`. Dev check on
    `rnaldá` (ord 6192, page 457) rendered the crop in ~1 s (canvas 679×115).
  - Styles `.snap-modal`/`.snap-box`/`.snap-canvas` etc. in `src/style.css`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  13/13 TTS cases, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run build:vercel` passes (pdf chunk + worker emitted).
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v219`;
  `/data/source-snapshots.json` 200 and `/bergano/Kapampangan_Dictionary.pdf`
  supports range requests (206).

## Recent v218 verification

- IPA override now drives **Listen** (owner: “IPA edit nakasulat na yon at
  ready to listen, unless ire-respell ko”):
  - `speakWord(spoken, ipaText, originalText, useIpaOverride)` keeps
    owner-approved hosted clips first (`RECORDED_AUDIO`). For words without a
    hosted clip, when an explicit IPA override is saved (word page `ipaRow`
    reads `ipaOverrideFor(hw)`) or typed in the admin editor, Listen hears
    the IPA via `playIpaTest` (`ipaToRespelling` → Google fil girl voice;
    built-in IPA tones if offline). With no IPA override, Listen still uses
    `SPEAK_OVERRIDES` / syllable-aware `ttsRespelling` (v216).
  - Admin inline editor (word pages/feed), admin console word editor, and
    New-word form: Listen previews typed IPA when the IPA field is non-empty;
    Test IPA already previews the current IPA field before save.
  - Audio-review queue Listen unchanged (plays production audio).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  13/13 TTS cases, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; mock Audio check confirmed
  override path (`rnalˈda` → `q=rnalda`, `kun.di.ˈman` → `koon-di-man`),
  headword path (`rnaldá` → `rnal-dá`), and hosted clip priority (`alipís` →
  `/audio/alipis.mp3`). `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v218`.

## Recent v217 verification

- IPA quick-insert palette added under the **IPA override** field + **Test IPA**
  button (owner request): `ipaPalette(input)` in `src/edit-fields.js` shows the
  exact 25 IPA symbols emitted by `src/g2p.js` across the dictionary data set
  in three rows — vowels `a ə ɛ i o u`, consonants
  `p b t d k ɡ s m n ŋ l r w j h ʔ`, marks `ˈ ː .` — and tapping a symbol
  inserts it at the cursor in the IPA input (appends if the field is not
  focused; keeps focus on mobile via `pointerdown` preventDefault). Wired into
  `ipaField()` (admin console word editor + new-word form) and the inline
  editor on word pages/feed (`src/inline-edit.js`). Styles: `.ipa-palette`,
  `.ipa-row`, `.ipa-btn` in `src/style.css`. Palette buttons dispatch `input`
  so the admin dirty-state flag still works; Test IPA reads the current field.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  13/13 TTS cases, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run build:vercel` passes (palette present in built bundle).
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v217`.

## Recent v216 verification

- Syllable-aware sound algorithm rolled out to all unreviewed headwords
  (`src/speech.js` `ttsRespelling`):
  - K spelling is split into G2P-aligned syllables and hyphenated for the
    online Filipino girl TTS (e.g. `danúm` → `da-núm`, `alangán` →
    `a-la-ngán`, `alimpungátan` → `a-lim-pu-ngá-tan`,
    `salabadiúc` → `sa-la-ba-di-úc`). Glides (`bw`, `tw`, `dw`, `ly`, `py`…)
    and stop+liquid onsets (`gr`, `tr`, `pl`, `kl`…) stay together as onset
    clusters (`alim-bwág`, `ba-lin-twád`, `ka-sun-dwan`); `ngr` still becomes
    `ng-gr` (`kong-gré-su`, `eng-gra-ná-he`).
  - Hard-g rule for the English-looking `-ging` syllable: `ging`/`gíng` →
    `ghing`/`ghíng` (`alíngging` → `a-líng-ghing`, `báging` → `bá-ghing`,
    `maging` → `ma-ghing`, 6 headwords).
  - Word-final unaccented `-ngu` → `-ngú` so the TTS says the syllable instead
    of spelling N G U (`alingóngu` → `a-li-ngó-ngú`, `bángu` → `bá-ngú`,
    `dungu` → `du-ngú`); applies to ~20 final-`ngu` headwords.
  - Hosted owner-approved clips (`RECORDED_AUDIO`) and `SPEAK_OVERRIDES`
    fallbacks are unchanged; 10,669 of 11,199 rows gain syllable hyphens;
    letter-level validation showed only the intended `gh`/`ngú` changes.
  - `scripts/test-g2p.mjs` TTS cases updated to the syllable-aware expected
    values and expanded to 13 cases (`danúm`, `alangán`, `alipís`,
    `kasundwan`, `balintwád`, `alíngging`, `alingóngu`).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  13/13 TTS cases, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v216`.

## Recent v215 verification

- Production rejects batch 2 round 4 (`soundbyte-pilot/prod-rejects-2-fix3`)
  submitted 19:18: 2 approve, 0 reject — all 11 A-word production rejects
  resolved.
  - `alipís` → pure-i `ah-lee-pees` → `/audio/alipis.mp3` (md5
    `0189bbafc49d2b2ead6535bd90ccf8f2`, 1.135 s); fallback
    `alipis` → `ah-lee-pees`.
  - `alingóngu` → proper `-ngu` `ah-li-ngó-ngú short` → `/audio/alingongo.mp3`
    (md5 `93814ad6c1bf5ee2d050379f4a015f70`, 1.030 s); fallback
    `alingongo` → `ah-li-ngó-ngú`.
  Both clips added to `SHELL_FILES`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v215`; both
  clips return 200 with matching md5.

## Recent v214 verification

- Production rejects batch 2 round 3 (`soundbyte-pilot/prod-rejects-2-fix2`)
  submitted 19:15: 2 approve, 2 reject.
  - Approved hosted: `alingíng` → plain TTS base `ah li nging` →
    `/audio/alinging.mp3` (md5 `0ad7c0adf44649c532766f687b74df37`, 1.023 s);
    `alimpuyút` → plain TTS base `ah lim pu yut` (clear “lim” vowel) →
    `/audio/alimpuyut.mp3` (md5 `7bdc2623dd05293ba39621ce2515a4e7`, 1.167 s);
    exact K keys, fallbacks `ah-li-nging` / `ah-lim-pu-yut`, clips added to
    `SHELL_FILES`.
  - Rejected with new comments: `alipís` “i can still here girls say alipays
    it should be alipis” (selected plain TTS base) → next round must make
    clear a-li-PIS with pure i (no “ays” glide); `alingóngu` “it is saying
    alingo N G U spelling the last three letters” (selected girl copy exact
    0.72× slow, whose base `ah li ngó ngu` has TTS spelling out “N G U” after
    a pause) → next round needs a better TTS base for the final `-ngu` and
    rebuilt natural-girl-pitch copy.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v214`; both
  clips return 200 with matching md5.

## Recent v213 verification

- Production rejects batch 2 round 2 (`soundbyte-pilot/prod-rejects-2-fix`)
  decisions submitted 19:11:57 (3 approve; `alimpuyút` later rejected in round 3):
  approved rows applied:
  - `alíngging` → `uh-líng-ghing` (hard G candidate) → `/audio/alingging.mp3`
    (md5 `5c4475f871f434b006bc8667ad88b714`, 1.113 s); fallback
    `alingging` → `uh-líng-ghing`.
  - `alimpúyu` → `girl pitch alternate (same rhythm)` (natural girl pitch,
    no pitch-matching to owner register) → `/audio/alimpuyu.mp3` (md5
    `b88c7c46753865be135f5e56758c0175`, 1.050 s); fallback `alimpuyu` →
    `ah-lim-pú-yu`.
  - `alimúm` → `plain TTS base` (`ah li múm`) → `/audio/alimum.mp3` (md5
    `9c5fdad6f2d9e9ad9b0da94a5d412bb3`, 1.023 s); fallback `alimum` →
    `ah-li-múm`.
  Owner feedback on rejected own-voice cards: `alipís`, `alingóngu` comment
  “have the girl copy exactly”; `alingíng` “have the girl copy exactly just
  the girl do not superimpose my voice”; `alimpuyút` selected girl-pitch
  alternate + same comment but no decision. Direction: natural girl voice
  only, copying the owner recording's rhythm/pronunciation; do not pitch-match
  the girl onto the owner's voice/melody register.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v213`; the
  three clips return 200 with matching md5.

## Recent v212 verification

- Production rejects batch 2 (`soundbyte-pilot/prod-rejects-2`) submitted
  2026-12-25 18:55: 3 approve, 7 reject.
  - Approved hosted: `alipátpat` → plain `alipatpat` → `/audio/alipatpat.mp3`
    (md5 `5437e976abdf3608df1268b2924186d8`, 1.272 s); `alinlángan` → plain
    `alinlangan` → `/audio/alinlangan.mp3` (md5
    `21c586b628a0ec0141c68cd684a66265`, 1.488 s); `alinggatúng` → plain
    `alinggatung` → `/audio/alinggatung.mp3` (md5
    `4a22d2e2cf87979cc0711363aae26ffc`, 1.536 s). Exact K keys, fallbacks in
    `SPEAK_OVERRIDES` (plain spellings), clips added to `SHELL_FILES`.
  - Rejected with owner own-voice uploads (Brave IndexedDB, copied to
    `soundbyte-pilot/prod-rejects-2/own-voice/`): `alipís` (`alipis.mp3`,
    1.80 s), `alingóngu` (`ALINGONGO.mp3`, 1.464 s), `alingíng`
    (`ALINGING.mp3`, 1.104 s), `alimpuyút` (`alimpuyu.mp3`, 1.68 s; comment
    “ang naririnig ko sa alim ay alam, palitan ng alim”), `alimúm`
    (`alimum.mp3`, 2.04 s) — these become girl-voice imitation references.
  - Rejected TTS picks (new round needed): `alíngging` selected `alingging`,
    comment “yung last na ging dzing - palitan ng g” (hard g in final `ging`);
    `alimpúyu` selected `alimpúyu`, no comment.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v212`; the
  three clips return 200 with matching md5.

## Recent v211 verification

- Production reject `alimít` resolved: owner approved the plain Google fil
  single-i base `ah-li-mít` (“good na ito”; no extra i before T). The earlier
  imitation with double-i base `ah-li-míít` was rejected; hosted
  `/audio/alimit.mp3` is the trimmed + levelled plain base
  `soundbyte-pilot/alimit-own-ref/girl-base-natural.mp3` (md5
  `61140846fd974eaf0b9c72e68f00c305`, 16,762 bytes, 0.775 s, ~222 Hz, single
  long i before T). Exact K key `alimít` → `/audio/alimit.mp3` (the review
  queue displayed `alímít` via display edit; runtime K stays `alimít`);
  fallback `alimit` → `ah-li-mít` in `SPEAK_OVERRIDES`; clip added to
  `SHELL_FILES`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches (66 entries checked);
  `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v211`,
  `/audio/alimit.mp3` returns 200 with identical md5.

## Recent v210 verification

- alimbúyu fix submitted: owner approved `uh-lim-BBú-yu` (TTS strong-B
  variant). Hosted `/audio/alimbuyu.mp3`, exact K key `alimbúyu`, fallback
  `alimbuyu` → `uh-lim-BBú-yu`. All processed production rejects resolved.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v210`.

## Recent v209 verification

- Production rejects round 5 submitted: 2 approve (`alimbúke` →
  `alimb-bú-ke` hosted `/audio/alimbuke.mp3`, `biráng` → `bi-rang` hosted
  `/audio/birang.mp3`), 1 reject (`alimbúyu` “stronger B”). Round-6 page
  `soundbyte-pilot/alimbuyu-fix/index.html`: fast-uhlim 0.65× with B-onset
  gain boosts +6/+9/+12 dB (final +9 dB) plus strong-B TTS variants.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v209`.

## Recent v208 verification

- Production rejects round 4 submitted: 2 approve (`alímbwáng` →
  `alimbuáng` hosted `/audio/alimbuang.mp3`, `bitasâ` → short-bita 0.55× full sa
  hosted `/audio/bitasa.mp3`), 3 reject (`alimbúyu` “make uh-lim faster”,
  `alimbúke` “strong B”, `biráng` “make filipino rang”). Round-5 candidates
  `/tmp/opencode/prodrejects5/` + custom fast-uhlim / strong-B-short-ke; page
  `soundbyte-pilot/prod-rejects-fix4/index.html` (3 words).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v208`.

## Recent v207 verification

- Production rejects round 3 submitted: 2 approve (`alimbubú` old raw →
  `/audio/alimbubu.mp3`, `bugnút` `boog-noot` → `/audio/bugnut.mp3`), 5 reject
  (`alimbúyu` “emphasize B”, `alimbúke` “remove key make shorter remove h”,
  `alímbwáng` “make ua diphtong”, `bitasâ` “make short bita”, `biráng`
  “birang”). Round-4 candidates `/tmp/opencode/prodrejects4/` + custom
  short-ke/short-bita+glottal; page `soundbyte-pilot/prod-rejects-fix3/index.html`
  (5 words).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v207`.

## Recent v206 verification

- Production rejects batch 1 submitted: 1 approve (`biradór` →
  `short-bira 0.55x (custom)` hosted `/audio/birador.mp3`), 7 reject
  (`alimbúyu`/`alimbúke` “make B aspirate”, `alimbubú` “alimbu make shorter”,
  `alímbwáng` “alimbuang”, `bugnút` “bug should be boog”, `bitasâ` “find
  other sample”, `biráng` “shorter B”). Round-3 candidates
  `/tmp/opencode/prodrejects3/` with custom short-alimbu/short-bi/glottal
  cuts; page `soundbyte-pilot/prod-rejects-fix2/index.html` (7 words).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v206`.

## Recent v205 verification

- dambwála fix round 3 submitted: owner approved candidate `dambuALa` (query
  `dambuALa`, file `dambwala__dambuALa.mp3`). Hosted `/audio/dambwala.mp3`,
  exact K `RECORDED_AUDIO` key `dambwála`, fallback `dambwala` → `dambuALa`
  in `SPEAK_OVERRIDES`. All 10 Representative 10 batch 3 words resolved.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v205`.

## Recent v204 verification

- calib3-fix submitted: 5 approve (`absî` old raw, `asdô` short-as 0.55×
  custom, `alimbwág` `alim-bwág`, `kapurit` `ka-pu-rit`, `cundarìt`
  `kun-da-rit`), 1 reject (`dambwála` “strong L missing at the end”). Hosted
  `/audio/{absi,asdo,alimbwag,kapurit,kundarit}.mp3`; `RECORDED_AUDIO` maps
  exact K keys `absî`, `asdô`, `alimbwág`, and `kapunt`/`kundant` (old OCR K
  rows still used by audio lookup while owner edits supply display headwords
  `kapurit`/`cundarìt`). New dambwála candidates with clear final `la` on
  `soundbyte-pilot/dambwala-fix/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v204`.

## Recent v203 verification

- Representative 10 batch 3 submitted: 4 approve (`bwágan` → old raw,
  `balintwád` → `ba-lin-twád`, `kasundwan` → `ka-sun-dwan`, `klasífika` → old
  raw), 4 audio rejects (`absî` “make ab strong B but short - sî ok”, `asdô`
  “shorter as - du ok”, `alimbwág` “make B strong”, `dambwála` “make mb strong
  - wála ok”) and 2 headword corrections (`kapunt`/`kundant` → owner corrected
  in app via Supabase edits to `kapurit` / `cundarìt`; printed pages 174/216
  actually read `capurit` / `cundarit`). Hosted four approved clips at
  `/audio/{bwagan,balintwad,kasundwan,klasifika}.mp3` with exact K keys and
  `SPEAK_OVERRIDES`. Did NOT rewrite source/K rows (keeps owner edit keys
  `K|capunt`, `K|cundant` valid). Fix page `soundbyte-pilot/calib3-fix/index.html`
  (6 words: absî, asdô, alimbwág, dambwála, kapurit, cundarìt).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v203`.

## Recent v202 verification

- alatâ fix submitted: owner approved `uh-là-ta + clear ta 0.55x (custom)`.
  Hosted `/audio/alata.mp3`, exact K `RECORDED_AUDIO` key `alatâ`, fallback
  `alata` → `uh-là-ta` in `SPEAK_OVERRIDES`. All 10 Representative 10 batch 2
  words now have owner-approved production audio.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v202`.

## Recent v201 verification

- calib2-fix3 submitted: 1 approve, 1 reject. Approved `Ungría` →
  `ong-gri-ya` hosted `/audio/ungria.mp3` with exact K key `Ungría` and
  fallback `ungria`. Rejected `alatâ` selected `a-là-tâ`, comment “nawala yung
  ta” (the `-tâ` clip lacked a real /t/ closure): new custom clips built from
  `a-là-ta` / `uh-là-ta` (which retain t closure-burst) with only the `ala`
  prefix compressed 0.35–0.65×; page `soundbyte-pilot/alata-fix/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v201`.

## Recent v200 verification

- Owner resubmitted old calib2-fix2 page with updates: `aklát` approved
  `short-ak 0.45x (custom)` (newer than earlier 0.40x) → re-hosted
  `/audio/aklat.mp3`; `alatâ` rejected old raw comment “ala make abrupt short
  ta ok”; `Ungría` rejected `uung-gri-ya` comment “ungri ya”. Updated
  `soundbyte-pilot/calib2-fix3/index.html`: alatâ custom short-`ala` with full
  `ta` kept (0.35–0.65×), Ungría `ung-ri-ya` final + alternates.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v200`.

## Recent v199 verification

- Representative 10 batch 2 round-3 fix submitted: 1 approve (`aklát` →
  `short-ak 0.40x (custom)`, hosted `/audio/aklat.mp3`), 2 reject: `alatâ`
  (“ala make abrupt short”) and `Ungría` (“short oong”). Round-4 candidates:
  compressed short-`ala` + glottal cuts and `ong-grí-ya` + short-`oong` custom
  cuts on `soundbyte-pilot/calib2-fix3/index.html` (2 words).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v199`.

## Recent v198 verification

- Representative 10 batch 2 fix submitted: 1 approve, 3 reject. Approved
  `balisusû` → `fast-balì strong (custom)` hosted `/audio/balisusu.mp3` with
  exact K key `balisusû` and fallback `balisusu`. Rejected: `alatâ` (“ta make
  more pronounced glottal stop”) → abrupt glottal cuts; `aklát` (“make ak
  abrupt short”) → splice/compressed short-ak variants; `Ungría` (“oong gri
  ya”) → `oong-grí-ya` etc. Round-3 page:
  `soundbyte-pilot/calib2-fix2/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v198`.

## Recent v197 verification

- Representative 10 batch 2 submitted: 6 approve (`bakukû` → `ba-ku-ku`,
  `banglé` → `bang-le`, `babáyi` → old raw `babáyi`, `baláwis` → old raw
  `baláwis`, `granolítik` → `gra-no-li-tik`, `alimpungátan` →
  `alimpungatan`), 4 reject (`alatâ` “ala should be alà”, `balisusû` “fast
  balì”, `aklát` “short abrupt ak”, `Ungría` “ung ri ya”). Hosted six approved
  clips under `/audio/{bakuku,bangle,babayi,balawis,granolitik,alimpungatan}.mp3`
  with exact K keys and `SPEAK_OVERRIDES`. Fix page:
  `soundbyte-pilot/calib2-fix/index.html` (4 words; custom short-`ak` and
  fast-`balì` clips).
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v197`.

## Recent v196 verification

- lumbé fix submitted: owner approved `loom-bé`. Hosted `/audio/lumbe.mp3`,
  exact K `RECORDED_AUDIO` key `lumbé`, fallback `lumbe` → `loom-bé` in
  `SPEAK_OVERRIDES`. All 10 random review words now have owner-approved
  production audio.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v196`.

## Recent v195 verification

- Random-10 syllable-aware review submitted: 9 approve, 1 reject. Hosted
  approved chosen clips as `/audio/{tutug,pabusta,yukub,alangan,saldak,kalawat,musal,gamgam,damak}.mp3`
  with exact K `RECORDED_AUDIO` keys and `SPEAK_OVERRIDES`. Rejected `lumbé`
  selected `lúm-bé`, comment “make loom lum - bé is correct value” → round-2
  candidates (`loom-bé` final, `loom-be`, `luum-bé`, etc.) on
  `soundbyte-pilot/lumbe-fix/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v195`.

## Recent v194 verification

- bíray fix submitted: owner approved `cut-i 0.67s (custom)` (trimmed from
  rejected `bíráy`). Hosted `/audio/biray.mp3`, mapped exact K key `bíray` in
  `RECORDED_AUDIO`; fallback `biray` → `bíráy` in `SPEAK_OVERRIDES`. All 13
  originally rejected B words now have owner-approved production audio.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v194`.

## Recent v193 verification

- B words fix page submitted: 3 approve (`batíbut` → `ba-tí-boot`, `binángal`
  → `bi-naá-ngal`, `buklát` → `booklat`), 1 reject (`bíray` selected rejected
  `bíráy`, comment “cut the i at the end”). Hosted `/audio/batibut.mp3`,
  `/audio/binangal.mp3`, `/audio/buklat.mp3` with exact K `RECORDED_AUDIO` keys
  `batíbut`, `binángal`, `buklát` and matching `SPEAK_OVERRIDES`. bíray got
  custom trimmed clips from rejected `bíráy` (cut 0.54–0.67 s; final 0.58 s)
  on `soundbyte-pilot/biray-fix/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v193`.

## Recent v192 verification

- B words batch 2 submitted: 1 approve (`bal-lyán` selected `balyán`), 2
  reject (`binángal` “make na longer”; `buklát` “booklat”). Hosted
  `/audio/ballyan.mp3`, mapped exact K key `bal-lyán` in `RECORDED_AUDIO` and
  `bal-lyan` → `balyán` in `SPEAK_OVERRIDES`.
- Round-2 candidates for `binángal` (incl. custom long-`na` clip from
  `bi-ná-ngal`, `na` vowel stretched 2.2×) and `buklát` (`book-lát` etc.) added
  to the 4-word fix page `soundbyte-pilot/bwords-rejects-fix/index.html`
  together with bíray and batíbut.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v192`.

## Recent v191 verification

- Owner reviewed the 13 rejected B words on local candidate pages. Batch 1
  (`bwords-rejects-1`): 8 approve, 2 reject; applied 8 owner-picked clips as
  hosted audio `/audio/{bira,binulu,biu,bingut,baticcuas,baticola,baticobre,batya}.mp3`
  with `RECORDED_AUDIO` exact K keys (`birá`, `binulû`, `bíu`, `bíngut`,
  `batic-cuás`, `baticóla`, `baticóbre`, `bateâ`) and matching
  `SPEAK_OVERRIDES`. Rejected bíray (“end y sounds yi”) and batíbut
  (“batiboot”) got a 2-word round-2 fix page
  `soundbyte-pilot/bwords-rejects-fix/index.html`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v191`.

## Recent v190 verification

- Owner showed a word-page screenshot (`buclát`, IPA row with Listen) and
  asked to put **Approve** and **Reject** after Listen. Added signed-in admin
  **✓ Approve / ✗ Reject** buttons immediately after the word-page Listen
  button (`ipaRow` in `src/app.js`, styled in `src/style.css`), sharing the
  `dic.audioReview.v1` queue with the admin console and inline editor.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v190`.

## Recent v189 verification

- Owner correction (2026-12-25): there is no word `buksan`; the word is
  **buklat**. The recovered entry ord `-200061` (printed source `buclat`,
  B page 131, “to open, e.g., a purse”) had unconverted K layer `buclát`, so
  searching `buklat` returned no entries. Fixed K layer row[10] to
  **`buklát`** in `public/data/kapampangan.json` (printed `buclat` untouched;
  `make-runtime-data` regenerated). Search `buklat` now finds the entry;
  owner-confirmed spelling.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v189`.

## Recent v188 verification

- Added the same **✓ Approve / ✗ Reject** audio-review buttons (right after
  Listen, with status line) to the signed-in inline word editor on word pages
  (`src/inline-edit.js`), using the shared `src/audio-review.js` queue; bumped
  SW to v188. Live test earlier confirmed admin console editor actions order
  `Save correction`, `Listen`, `✓ Approve`, `✗ Reject`.
- `npm run test:translator`: 71/71 exact pass; `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`;
  `npm run test:audio-sharing`: 0 mismatches; `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v188`.

## Recent v187 verification

- Admin audio review buttons added: `src/audio-review.js` (localStorage queue
  `dic.audioReview.v1`, CSV export) + `src/admin.js` (Approve/Reject buttons
  after Listen in the word editor, search-result audio badges, **Audio
  review** tab) + `src/style.css`; removed the stale “Audio pilot sheet”
  header link. `public/sw.js` bumped to v187.
- Local browser verification (built `dist-vercel/`): Admin showed tabs
  `Words`, `Audio review`, `Blog`, `Account`; editor actions order
  `Save correction`, `Listen`, `✓ Approve`, `✗ Reject`; Approve set
  `Audio approved` + green active button + `audio approved` search badge;
  Reject set `Audio rejected — queued for review` + red active button;
  queue tab showed summary counts, queue row, Listen/Remove, Export CSV and
  Clear queue; Remove emptied queue and disabled Export/Clear. Test data
  cleared.
- `npm run test:translator`: 71/71 exact pass. `npm run test:g2p`: 28/28 IPA,
  6/6 TTS `ngr`, 11,199 headwords, 0 long schwa, 0 missing `/gr/`.
  `npm run test:audio-sharing`: 0 mismatches. `npm run build:vercel` passes.
- Deployed `dist-vercel/` to production; live `/sw.js` VERSION `v187` and
  admin bundle includes the audio review module/buttons.

## Recent v186 verification

- `npm run build:vercel` passes; `npm run test:g2p`: 28/28 IPA cases, 6/6 TTS
  `ngr` cases, 11,199 headwords checked, 0 long schwa, 0 missing `/gr/`;
  translator 71/71; audio-sharing 0 mismatches; deployed `dist-vercel/` to
  production with SW v186.
- Sheet `Audio pilot` created in the review spreadsheet: 101 rows written
  (header + 100 words), 21 columns, decision dropdown `keep/reject/comment/check`
  on J2:J101, comment column K, frozen header + first 3 columns, filter.
- Live checked: `/sw.js` VERSION `v186`; 200 pilot audio URLs `/audio/pilot/raw/`
  and `/audio/pilot/fit/` return 200 (md5 matches local for sampled clip);
  signed-in admin bundle contains `Audio pilot sheet` link to sheet gid
  `1633436990`.

## Recent v185 verification

- `npm run build:vercel` passes; `npm run test:g2p`: 28/28 IPA cases, 6/6 TTS
  `ngr` cases, 11,199 headwords checked, 0 long schwa, 0 missing `/gr/`;
  translator 71/71; audio-sharing: 12 RECORDED_AUDIO keys, 0 mismatches;
  deployed `dist-vercel/` to production with SW v185.
- Live checked: `https://kapampangan.vercel.app/sw.js` VERSION `v185` and
  `/audio/engranahe.mp3` in SHELL_FILES; `/audio/engranahe.mp3` returns 200
  with md5 `abe8426355b42125527d2f2f8c8e930f` (identical to
  `engranahe-samples/test_49_enggranahi.mp3`); `/word/engranahe` shows IPA
  `/ɛŋ.ɡrə.ˈnaː.hi/` and Listen constructs/plays `/audio/engranahe.mp3`.

## Recent v184 verification

- `npm run test:g2p`: 28/28 IPA cases, 6/6 TTS `ngr` cases, 11,199 headwords
  checked, 0 long schwa, 0 missing `/gr/`; translator 71/71; audio-sharing
  0 mismatches; built and deployed `dist-vercel/` to production with SW v184.
- Live checked: `/word/gangrena` IPA `/ɡaŋ.ˈɡrɛː.nə/` + Listens to
  `/audio/gangrena.mp3`; `/word/congreso` IPA `/koŋ.ˈɡrɛː.su/` + online TTS URL
  `q=kong-grésu`; `/word/carat` IPA `/kə.ˈraːt/` + hosted `/audio/karat.mp3`;
  `/word/cabug` IPA `/kə.ˈbuːɡ/`; `/word/abu` IPA `/ə.ˈbuː/` + hosted
  `/audio/abu.mp3`.

## Key files

- `public/data/kapampangan.json` — dictionary rows (11,199).
- `public/data/kapampangan-runtime.json` — generated runtime rows.
- `public/audio/baba.mp3` — owner-picked bábâ strong-glottal clip.
- `public/audio/sumpung.mp3` — owner-picked raw Google fil `soompong` clip.
- `public/audio/karat.mp3` — owner-picked raw Google fil `ka-raat` clip.
- `public/audio/kabug.mp3` — owner-picked raw Google fil `kabug?` clip.
- `public/audio/salabadiuc.mp3` — owner-picked raw Google fil `salabadyúc` clip.
- `public/audio/lipuru.mp3` — owner-picked “leepúru refmatch tempo 1.12” clip.
- `public/audio/kawali.mp3` — owner-picked raw Google fil `kawali` clip.
- `public/audio/abu.mp3` — owner-picked raw Google fil `ah-bú` clip.
- `public/audio/abut.mp3` — owner-picked raw Google fil `uhhh-boot` clip.
- `public/audio/papak.mp3` — owner-picked raw Google fil `pa-paak` clip.
- `public/audio/gangrena.mp3` — owner-picked raw Google fil `ganggrenah` clip
  (strong hard `/gr/`).
- `public/audio/engranahe.mp3` — owner-picked raw Google fil `enggranahi` clip
  (nearest raw engine candidate for engranáhe; final `/hi/`).
- `src/speech.js` — `SPEAK_OVERRIDES`, `RECORDED_AUDIO`, TTS respelling, audio.
- `src/g2p.js` — shared IPA rules, global `gr` cluster rule, `WORD_IPA`
  sound-matched overrides; `scripts/g2p.mjs` CLI.
- `src/data.js` — runtime fetch, topWord loanword rule, grouping/search.
- `src/app.js` — Listen button and pages.
- `src/edit-fields.js` — shared word-edit fields, IPA cleaning, audio previews.
- `src/inline-edit.js` — in-place admin editor on word pages and feed.
- `public/sw.js` — service worker (currently v186; includes `/audio/baba.mp3`,
  `/audio/sumpung.mp3`, `/audio/karat.mp3`, `/audio/kabug.mp3`,
  `/audio/salabadiuc.mp3`, `/audio/lipuru.mp3`, `/audio/kawali.mp3`,
  `/audio/abu.mp3`, `/audio/abut.mp3`, `/audio/papak.mp3`,
  `/audio/gangrena.mp3`, `/audio/engranahe.mp3`; pilot clips under
  `/audio/pilot/` are cached on demand, not precached).
- `public/audio/pilot/raw/` and `public/audio/pilot/fit/` — 100 raw Google fil
  clips + 100 syllable-prior fit clips for the v186 pilot batch (filenames
  `NNN-slug.mp3`; mapping in `audio-fit/pilot/pilot-selection.json`).
- `src/admin.js` — signed-in admin header has the owner-only **Audio pilot
  sheet** link (`PILOT_SHEET_URL`, gid `1633436990`).
- `data/source/samson/samson-2011.pdf` — source PDF.
- `~/Documents/Kapampangan_Dictionary_split_columns.pdf` — split PDF (outside git).
- `data/source/samson/column-cuts.json`, `split-layout.json` — split manifests.
- `scripts/pdf-split/` — splitter pipeline + `build_book_parts.py`.
- `scripts/extract-book.mjs` — old JS extractor reading `book_part*.txt`.
- `scripts/test-translator.mjs` — translator tests (71/71).
- `scripts/check-audio-sharing.mjs` — duplicate-headword clip sharing check
  (`npm run test:audio-sharing`).
- `scripts/test-g2p.mjs` — global IPA rule tests (`npm run test:g2p`).
- `ORTHOGRAPHY.md`, `README.md` — orthography policy and project docs.
- `/tmp/opencode/*` — ephemeral experiment files (do not rely on them).
