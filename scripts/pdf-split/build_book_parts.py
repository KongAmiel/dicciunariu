#!/usr/bin/env python3
"""Build book_part01..06.txt from the physically split PDF.

Usage:
    python3 scripts/pdf-split/build_book_parts.py [out_dir]

Input:
    ~/Documents/Kapampangan_Dictionary_split_columns.pdf  (or $SPLIT_PDF)
    data/source/samson/split-layout.json
    data/source/samson/split-layout.json intro_ysplit map (already included)

Output:
    <out_dir>/book_part01.txt ... book_part06.txt
    (default out_dir: data/source/samson-split)

Each source page 11..832 becomes one <<<PAGE n>>> block carrying the *source*
page number. Split pages contribute both columns under the same marker; intro
pages skip the full-width essay page; keep pages contribute once. Entry lines
start at the column's left margin (prefix 6 spaces, matching
scripts/extract-book.mjs); continuation lines go flush left.
"""
import json
import os
import re
import sys
from collections import Counter

import pymupdf as fitz

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPLIT_PDF = os.environ.get(
    "SPLIT_PDF", os.path.expanduser("~/Documents/Kapampangan_Dictionary_split_columns.pdf")
)
LAYOUT = os.environ.get(
    "LAYOUT", os.path.join(ROOT, "data", "source", "samson", "split-layout.json")
)
OUT_DIR = sys.argv[1] if len(sys.argv) > 1 else os.environ.get(
    "OUT_DIR", os.path.join(ROOT, "data", "source", "samson-split")
)
PARTS = 6
LINE_TOL = 2.6
INDENT = 7
MIN_X = 1.0  # clip tails of the other column start just left of the cut (<= 0.9pt)
MAX_X_RATIO = 0.9  # stray marks start in the far-right margin

LETTER_HEAD_RE = re.compile(r"^([A-ZÑ]{1,2})\s+\1$", re.I)


def is_letter_head(s):
    return bool(LETTER_HEAD_RE.match(s.strip()))


def is_drop(s):
    t = s.strip()
    if not t:
        return True
    if re.match(r"^\d{1,4}$", t):
        return True
    if re.match(r"^kapampangan dictionary$", t, re.I):
        return True
    if re.match(r"^kapampangan\s+d\s*i\s*c\s*t\s*i\s*o\s*n\s*a\s*r\s*y$", t, re.I):
        return True
    if not re.search(r"[A-Za-zÀ-ÿ]", t):
        return True
    return False


def column_lines(page, filter_edges):
    """Return the text lines of one single-column split page."""
    pd = page.get_text("dict")
    width = page.rect.width
    spans = []
    for block in pd["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                text = span["text"]
                if not text.strip():
                    continue
                x0, y0, x1, y1 = span["bbox"]
                if x0 < MIN_X:
                    continue
                if filter_edges and x0 > width * MAX_X_RATIO:
                    continue
                spans.append((y0, x0, x1, text))
    spans.sort(key=lambda t: (t[0], t[1]))
    rows = []
    for y0, x0, x1, text in spans:
        if rows and abs(rows[-1]["y"] - y0) <= LINE_TOL:
            rows[-1]["items"].append((x0, x1, text))
        else:
            rows.append({"y": y0, "items": [(x0, x1, text)]})
    out = []
    for row in rows:
        items = sorted(row["items"])
        text = ""
        prev_x1 = None
        for x0, x1, s in items:
            if prev_x1 is not None:
                gap = x0 - prev_x1
                need_space = (
                    gap > 0.45
                    or (re.search(r"[a-zà-ÿ]$", text, re.I) and re.match(r"^[A-ZÀ-Þ]", s))
                    or (re.search(r"[,;:.]$", text) and not re.match(r"^[)\].,;:!?]", s))
                )
                if need_space and not text.endswith(" "):
                    text += " "
            text += s
            prev_x1 = x1
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            out.append({"x0": items[0][0], "y": row["y"], "text": text})
    kept = [r for r in out if not is_drop(r["text"]) and not is_letter_head(r["text"])]
    # Running head: the first line of a column is a short word group with no
    # punctuation, set well above the body (same rule as scripts/pdf-to-text.mjs).
    if len(kept) >= 2:
        head, nxt = kept[0], kept[1]
        if (
            nxt["y"] - head["y"] > 18  # PyMuPDF y grows downward
            and not re.search(r"[.,;:!?]", head["text"])
            and len(head["text"].split()) <= 3
        ):
            kept = kept[1:]
    return kept


def continuation_margin(lines):
    votes = Counter(round(l["x0"]) for l in lines)
    return votes.most_common(1)[0][0] if votes else 0


def main():
    doc = fitz.open(SPLIT_PDF)
    layout = json.load(open(LAYOUT, encoding="utf-8"))["layout"]
    pages = []
    for rec in layout:
        src = rec["src"]
        if src < 11 or src > 832:
            continue
        kind = rec["kind"]
        if kind == "split":
            idxs = [rec["out_start"] - 1, rec["out_start"]]
        elif kind == "intro":
            idxs = [rec["out_start"], rec["out_start"] + 1]  # skip essay page
        else:
            idxs = [rec["out_start"] - 1]
        rows = []
        for idx in idxs:
            lines = column_lines(doc[idx], filter_edges=(kind != "intro"))
            cont = continuation_margin(lines)
            for line in lines:
                rows.append(
                    {"starts": line["x0"] < cont - INDENT, "text": line["text"]}
                )
        pages.append({"page": src, "rows": rows})

    os.makedirs(OUT_DIR, exist_ok=True)
    per = -(-len(pages) // PARTS)
    for p in range(PARTS):
        chunk = pages[p * per : (p + 1) * per]
        out = []
        for pg in chunk:
            out.append(f"<<<PAGE {pg['page']}>>>")
            for row in pg["rows"]:
                out.append(("      " if row["starts"] else "") + row["text"])
        path = os.path.join(OUT_DIR, f"book_part0{p + 1}.txt")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write("\n".join(out) + "\n")
        print(path, len(chunk), "pages")
    print("done", len(pages), "pages")


if __name__ == "__main__":
    main()
