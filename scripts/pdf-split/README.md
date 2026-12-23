# Physical two-column split of the Samson PDF

The PDF text layer merges the left and right columns on some pages because the
right column's headword sometimes starts slightly left of the fixed gutter.
Instead of guessing the gutter while reading the text, these scripts cut every
dictionary page **physically** into separate single-column pages. The text layer
survives the crop, so extraction afterwards never crosses columns.

## Pipeline

Run from the repo root (needs `pymupdf` and `numpy`):

```sh
python3 scripts/pdf-split/compute_cuts.py   # -> data/source/samson/cuts_line.json
python3 scripts/pdf-split/diag_profile.py   # -> data/source/samson/profile_diag.json
python3 scripts/pdf-split/validate_cuts.py  # -> data/source/samson/column-cuts.json
python3 scripts/pdf-split/build_final.py    # -> ~/Documents/Kapampangan_Dictionary_split_columns.pdf
                                            #    data/source/samson/split-layout.json
```

Input: `data/source/samson/samson-2011.pdf` (identical to
`~/Documents/Kapampangan_Dictionary.pdf`, md5 `58889498613018068faf2ffd5c0cd1ca`).
The split PDF is written to `~/Documents/` (~47 MB, kept out of git).

## Result (current)

- 835 source pages -> 1649 single-column pages.
- `column-cuts.json`: per source page 11..832
  - `type: "split"` (774 pages): `cut` (x in points), gap width, rail ink.
  - `type: "intro"` (20 pages): essay on top, two headword columns below;
    `y_split` (points), plus the column `cut`.
  - `type: "keep"` (28 pages + pages outside 11..832): single-column tail or
    blank page, copied whole.
- `split-layout.json`: ordered list for all 835 source pages:
  - `src`: source page number (1-based)
  - `kind`: `split` | `intro` | `keep`
  - `out_start`: **1-based** first output page in the split PDF
    - `split`: `out_start` = left column, `out_start + 1` = right column
    - `intro`: `out_start` = full-width essay (skip for dictionary text),
      `out_start + 1` = left column, `out_start + 2` = right column
    - `keep`: `out_start` = whole page
  - `intro_ysplit`: essay/column split y (points) per intro page.

## Verified

Reading the split PDF directly with PyMuPDF shows clean entries:

- source p.429 (right column, output p.848): `lipuro` and `liput` are separate
  entries with their definitions.
- source p.692 (output pp.1372-1373): the old `ability etc` cross-column merge
  is gone.

## Next step

Build `book_part01..06.txt` from the **split PDF** using `split-layout.json`
(source page markers, 6-space indent for entry-start lines; skip the `intro`
essay page), then run `scripts/extract-book.mjs` and cross-check the app.
