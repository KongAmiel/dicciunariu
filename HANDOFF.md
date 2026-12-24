# HANDOFF — Samson dictionary recovery

Updated 2026-12-24. Read this first in a new session.

## Where things stand

- Repo: `/home/kongamiel/Documents/Default Project/dicciunariu-github`
- Branch: `recover-pdf-headwords` was fast-forward merged into `main` and
  deployed 2026-12-24. Live `main` / `https://kapampangan.vercel.app` is
  service-worker **v117** (verified live: 11,222 rows, 88 new rows + 4 page-11 entries; K headwords carry
  owner-reviewed diacritics from the scanned underlines; glide rules documented in
  `ORTHOGRAPHY.md`).
- `public/data/kapampangan.json`: **11,222 rows**:
  - positives `1..10997` sequential (the misplaced `cata` row with ord `10997`
    was moved to the end of the positives).
  - owner rows `-100001..-100007`.
  - recovered rows `-200001..-200126` (117 recovered + 9 curated from the
    owner's review; curated remapped from colliding `-200101..-200109` to
    `-200118..-200126`).
  - new verified rows `-200127..-200214` (88 rows).
  - no duplicate ords; working tree clean.
- Audit of the 86 unique missing candidates from the split extraction:
  - **85 rows added** from the old split extraction: 79 clean single-word
    entries (82 rows; `batic`, `bugo`, `wacwac` have two entries each) plus
    `ara`, `ara, batung`, `Judas Iscariote`, `C, c`; `thesauil` was corrected
    to the printed `sauil`.
  - **3 more rows added** after regenerating parts with the fixed builder:
    `calutu` (printed `calutu, n.`; the PDF text layer garbled it as
    `calutu.v ft.`), `laguso`, `posforo`.
  - **Rejected artifacts**: `achata, a corruption` and `ampón, con), and`
    (fragments of entries already in the app), `bague.n.brine,pickle`
    (`bague` in app), `lea, Pagcasusian, P` (continuation of `susî`),
    `Paral (Sp` (duplicate of app row 7360 `Paral`), `up` (tail of a left
    column line leaking past the gutter), `thesauil` (artifact; real `sauil`).
- Owner finished the `PDF missing review` sheet earlier: 91 Keep = 28
  duplicates in app + 63 fresh; 11 plausible headwords curated → 9 added
  (`alug-gug`, `ampac-ampac`, `astaca`, `balit-tio`, `bal-lyan`, `binangal`,
  `cab-bla`, `cab-bling`, `tumau`), 2 skipped (`arca`, `as-suas` — `as-suas`
  is now added from the split extraction as `as-suas`).
- Translator tests: 71/71 pass. Vite build passes.

## What worked (keep this)

- **Physical column split of the PDF** is the breakthrough. Every dictionary
  page is cut vertically into two single-column pages at a per-page gutter line
  computed from the rendered ink image (144 dpi). Output:
  `~/Documents/Kapampangan_Dictionary_split_columns.pdf` (1649 pages; text layer
  survives). Intro pages (20) are split horizontally first: full-width essay on
  top, then the two headword columns.
- Splitter pipeline lives in `scripts/pdf-split/` (see its README). Manifests
  are committed: `data/source/samson/column-cuts.json` and
  `data/source/samson/split-layout.json`.
- `scripts/pdf-split/build_book_parts.py` builds `book_part01..06.txt` from the
  split PDF + layout (source page markers, 6-space entry indent, drops
  running heads/page numbers/footers and clipped gutter tails). Regenerated
  extraction: **11,194 entries** (`/tmp/opencode/kp-py3.json`), clean at p.429
  (`lipuro`/`liput`), p.692 (no `ability etc`), p.149 (`C, c`), p.697 (`T,t`),
  p.647 (`sauil`, no `thesauil`).
- Verified on the split PDF text layer: source p.429 yields clean `lipuro` and
  `liput` entries; source p.692 no longer produces `ability etc`.
- `scripts/sheet-fill.mjs` has `--audit-keeps` (list Keep decisions vs app
  duplicates).

## What failed (do not repeat)

- JS text-layer heuristics on the original PDF (fixed gutter, mode margin,
  segment gaps, hybrid gutter, font+margin, outdent heuristics): best was
  10,708 entries but missed printed headwords (`lipuro`); the margin variant
  gave 12,048 but still missed `lipuro`. Only the physical split is trustworthy.
- Margins on split pages are not safe: real body lines can sit at y<40 or near
  the strip top (e.g. `itinerario` p.364). Drop running heads/footers by shape
  and content instead, and skip margin filters on intro column strips.
- PyMuPDF span bboxes: leaked fragments of the other column can start just left
  of the cut (e.g. `up.`, `the` before `sauil`). Drop spans with `x0 < 1`.
- PyMuPDF y grows downward; the running-head gap check is `next.y - head.y > 18`.
- Do not run `scripts/extract-book.mjs` directly against the branch data: it
  writes `public/data/kapampangan.json`. Use a copy with temp SRC/OUT.
- The 198-word scraped IPA wordlist was noisy/non-scholarly and was deleted.
  Do not use it or bring it back. G2P remains a sketch.
- Do not use Tagalog in UI text. Translator tests are exact-match, not substring.
  Never overwrite live dictionary data casually; work on the branch and keep the
  owner's corrections/spellings intact.
- `scripts/pdf-split/__pycache__/*.pyc` are tracked in git; do not delete them.

## Exact next step

1. Deployed and pushed: `main` at `54ffbed` (service worker `v117`); live data
   verified at 11,222 rows with diacritics applied.
2. Optional owner-confirmed cleanups: app rows 1891 (`an`) and 1892 (`the`) are
   old garbled fragments on page 149; row 10850 headword `wake._ft` on p.819 is
   garbled (likely `wake`). Do not change these without owner confirmation.
3. Still pending separately: IPA/G2P in `scripts/g2p.mjs` needs owner-confirmed
   vowel/stress/length rules.
4. For future deploys: bump `public/sw.js`, `npm run build:vercel`, copy
   `../dicciunariu/.vercel/project.json` to `dist-vercel/.vercel/project.json`,
   then `npx vercel@latest deploy --prod --yes` from `dist-vercel`.

## Key files

- `public/data/kapampangan.json` — app dictionary rows (11,218).
- `data/source/samson/samson-2011.pdf` — source PDF.
- `~/Documents/Kapampangan_Dictionary_split_columns.pdf` — split PDF (outside git).
- `data/source/samson/column-cuts.json` — per-page cut manifest.
- `data/source/samson/split-layout.json` — source page -> output page mapping.
- `scripts/pdf-split/` — splitter pipeline + `build_book_parts.py` (reproducible).
- `scripts/pdf-to-text.mjs` — old JS extractor (produced the committed
  `book_part*.txt`; superseded by the split-PDF approach).
- `scripts/extract-book.mjs` — reads `book_part*.txt` -> app JSON tuples.
- `scripts/g2p.mjs` — IPA sketch only.
- `data/pdf-missing-review.json` — the 95 review candidates.
- `/tmp/opencode/*` — ephemeral experiment files (do not rely on them; repo
  copies above are authoritative).
