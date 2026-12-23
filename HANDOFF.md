# HANDOFF — Samson dictionary recovery

Updated 2026-12-24. Read this first in a new session.

## Where things stand

- Repo: `/home/kongamiel/Documents/Default Project/dicciunariu-github`
- Branch: `recover-pdf-headwords` (pushed; **not merged/deployed**). Live `main`
  is still service-worker `v112`.
- `public/data/kapampangan.json` on the branch: **11,130 rows** (includes the
  117 recovered headwords + 9 curated from the owner's review).
- Working tree is clean after this handoff commit.
- Owner finished the `PDF missing review` sheet. Audit result (`--audit-keeps`):
  91 Keep = 28 duplicates already in the app (auto-reject) + 63 fresh; most fresh
  rows were fragments. Curated 11 plausible headwords: 9 added (`alug-gug`,
  `ampac-ampac`, `astaca`, `balit-tio`, `bal-lyan`, `binangal`, `cab-bla`,
  `cab-bling`, `tumau`), 2 skipped because there was no source row (`arca`,
  `as-suas`). No further owner action is pending on the sheet.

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
- Verified on the split PDF text layer: source p.429 yields clean `lipuro` and
  `liput` entries (output p.848); source p.692 no longer produces `ability etc`
  (output pp.1372-1373).
- `scripts/sheet-fill.mjs` now has `--audit-keeps` (list Keep decisions vs app
  duplicates).

## What failed (do not repeat)

- JS text-layer heuristics (fixed gutter, mode margin, segment gaps, hybrid
  gutter, font+margin, outdent heuristics): best was 10,708 entries but missed
  printed headwords (`lipuro`); the margin variant gave 12,048 but still missed
  `lipuro`. Only the physical split is trustworthy.
- Increasing DPI does not help text-layer extraction (embedded 150 dpi colour +
  300 dpi JBIG2 mask is fixed).
- The 198-word scraped IPA wordlist was noisy/non-scholarly and was deleted.
  Do not use it or bring it back. G2P remains a sketch.
- Do not use Tagalog in UI text. Translator tests are exact-match, not substring.
  Never overwrite live dictionary data casually; work on the branch and keep the
  owner's corrections/spellings intact.

## Exact next step

1. Write a split-PDF-to-`book_part` builder (Python/PyMuPDF is easiest):
   iterate `layout` in `data/source/samson/split-layout.json` in order and emit
   `<<<PAGE n>>>` blocks with the **source** page number `n`:
   - `split`: emit output page `out_start` then `out_start + 1` (both as page `n`);
   - `intro`: skip `out_start` (essay), emit `out_start + 1` then `out_start + 2`;
   - `keep`: emit `out_start` only.
   In each single-column page, lines at the column's left margin start a new
   entry (prefix 6 spaces, matching `scripts/extract-book.mjs`); continuation
   lines are indented ~17 pt and go flush left. Drop running heads/page numbers.
   Check `lipuro`/`liput` (p.429) and the absence of `ability etc` (p.692) in
   the generated parts.
2. Run `node scripts/extract-book.mjs` on the regenerated parts into a temp
   output first (back up `public/data/kapampangan.json` or copy the script like
   earlier `/tmp/opencode/extract-book-tmp2.mjs`). Inspect count, entries, and
   broken/merged samples with `--report`.
3. Cross-check split extraction vs branch app data (headwords + variant fields,
   normalized NFD/no accents) for the final A–Z missing list. Curate real printed
   headwords only. Add confirmed ones to the branch data, preserving existing
   rows and owner entries, then rebuild and commit.
4. When clean, run tests/build and deploy by the usual flow (bump
   `public/sw.js`, `npm run build:vercel`, copy `.vercel/project.json`, deploy
   `dist-vercel`), or leave deploy for the owner's go-ahead.
5. Still pending separately: IPA/G2P in `scripts/g2p.mjs` needs owner-confirmed
   vowel/stress/length rules.

## Key files

- `public/data/kapampangan.json` — app dictionary rows.
- `data/source/samson/samson-2011.pdf` — source PDF.
- `~/Documents/Kapampangan_Dictionary_split_columns.pdf` — split PDF (outside git).
- `data/source/samson/column-cuts.json` — per-page cut manifest.
- `data/source/samson/split-layout.json` — source page -> output page mapping.
- `scripts/pdf-split/` — splitter pipeline (reproducible).
- `scripts/pdf-to-text.mjs` — old JS extractor (produced the committed
  `book_part*.txt`; superseded by the split-PDF approach).
- `scripts/extract-book.mjs` — reads `book_part*.txt` -> app JSON tuples.
- `scripts/g2p.mjs` — IPA sketch only.
- `data/pdf-missing-review.json` — the 95 review candidates.
- `/tmp/opencode/*` — ephemeral experiment files (do not rely on them; repo
  copies above are authoritative).
