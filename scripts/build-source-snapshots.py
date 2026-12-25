#!/usr/bin/env python3
"""Build the per-headword source snapshot index from the Samson 2011 PDF.

Reads the PDF text layer + column cuts + split layout and writes
public/data/source-snapshots.json:
  boxes[ord] = [source_page, x0, y0, x1, y1]  (normalized 0..1 on the page)
The app renders that page region on demand from the hosted PDF
(/bergano/Kapampangan_Dictionary.pdf) — no cropped image files are stored.

Run from the repo root:
  python3 scripts/build-source-snapshots.py
Needs pymupdf.
"""
import collections
import json
import os
import re
import sys
import unicodedata

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_PATH = os.path.join(ROOT, 'data/source/samson/samson-2011.pdf')
CUTS_PATH = os.path.join(ROOT, 'data/source/samson/column-cuts.json')
LAYOUT_PATH = os.path.join(ROOT, 'data/source/samson/split-layout.json')
DATA_PATH = os.path.join(ROOT, 'public/data/kapampangan.json')
OUT_PATH = os.path.join(ROOT, 'public/data/source-snapshots.json')

MIN_PAGE = 11
MAX_PAGE = 832
TOP_LIMIT = 35.0    # skip running heads at the top of the page
BOTTOM_LIMIT = 665.0  # skip page numbers / footers at the bottom


def norm_tokens(value):
    text = unicodedata.normalize('NFD', str(value or ''))
    text = text.encode('ascii', 'ignore').decode().lower()
    return re.findall(r'[a-z0-9]+', text)


def load_pages(rows_by_page, doc, cuts, layout, intro_ysplit):
    pages = {}
    for pg in rows_by_page:
        page = doc[pg - 1]
        rect = page.rect
        lay = layout.get(pg, {})
        cutinfo = cuts.get(str(pg), {})
        kind = lay.get('kind', 'keep')
        cut = cutinfo.get('cut') if kind in ('split', 'intro') else None
        ysplit = lay.get('intro_ysplit') or (
            intro_ysplit.get(str(pg)) if kind == 'intro' else None
        )
        words = []
        for word in page.get_text('words'):
            x0, y0, x1, y1, txt = word[:5]
            if y0 < TOP_LIMIT or y1 > BOTTOM_LIMIT:
                continue
            if kind == 'intro' and ysplit and y1 <= float(ysplit):
                continue
            toks = norm_tokens(txt)
            if not toks:
                continue
            col = 0 if (cut is None or (x0 + x1) / 2 < float(cut)) else 1
            for tok in toks:
                words.append({
                    'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1,
                    't': tok, 'col': col,
                })
        words.sort(key=lambda w: (w['col'], round(w['y0'], 1), w['x0']))
        cols = {
            0: [w for w in words if w['col'] == 0],
            1: [w for w in words if w['col'] == 1],
        }
        pages[pg] = {'rect': rect, 'kind': kind, 'cut': cut, 'cols': cols}
    return pages


def match_page(pg, page_info, rows):
    """Greedy sequential headword match in book order (left column then right)."""
    cols = page_info['cols']
    cur_col, cur_y, cur_x = 0, -1.0, -1.0
    matches = {}
    for row in rows:
        ord_no = row[0]
        targets = []
        for src in (row[3], row[10]):
            tgt = norm_tokens(src)
            if tgt and tgt not in targets:
                targets.append(tgt)
        found = None
        for tgt in targets:
            n = len(tgt)
            for col in range(cur_col, 2):
                arr = cols[col]
                start = 0
                if col == cur_col:
                    while start < len(arr) and (
                        arr[start]['y0'] < cur_y + 0.4
                        or (abs(arr[start]['y0'] - cur_y) < 0.4 and arr[start]['x0'] <= cur_x)
                    ):
                        start += 1
                for i in range(start, len(arr) - n + 1):
                    if any(arr[i + k]['t'] != tgt[k] for k in range(n)):
                        continue
                    # Tokens of one headword must be close together (same line or wrapped)
                    if arr[i + n - 1]['y0'] - arr[i]['y0'] > 25:
                        continue
                    found = {
                        'col': col,
                        'y0': min(arr[i + k]['y0'] for k in range(n)),
                        'y1': max(arr[i + k]['y1'] for k in range(n)),
                        'x0': min(arr[i + k]['x0'] for k in range(n)),
                        'x1': max(arr[i + k]['x1'] for k in range(n)),
                    }
                    break
                if found:
                    break
            if found:
                break
        if found:
            matches[ord_no] = found
            cur_col = found['col']
            cur_y = found['y0']
            cur_x = found['x0']
    return matches


def main():
    doc = pymupdf.open(PDF_PATH)
    cuts = json.load(open(CUTS_PATH))
    layout_doc = json.load(open(LAYOUT_PATH))
    layout = {e['src']: e for e in layout_doc.get('layout', [])}
    intro_ysplit = layout_doc.get('intro_ysplit', {})
    rows = [
        r for r in json.load(open(DATA_PATH))
        if isinstance(r, list) and len(r) > 10
    ]
    rows_by_page = collections.defaultdict(list)
    page_by_ord = {}
    for row in rows:
        pg = row[2]
        if isinstance(pg, int) and MIN_PAGE <= pg <= MAX_PAGE:
            rows_by_page[pg].append(row)
            page_by_ord[row[0]] = pg

    pages = load_pages(rows_by_page, doc, cuts, layout, intro_ysplit)
    boxes = {}
    matched_total = 0
    full_pages = []
    unmatched = []
    for pg in sorted(rows_by_page):
        info = pages[pg]
        rlist = rows_by_page[pg]
        matches = match_page(pg, info, rlist)
        matched_total += len(matches)
        rect = info['rect']
        W, H = rect.width, rect.height
        # Per-column X extents from the text layer, with a little padding so the
        # scan ink around the edges stays visible.
        col_bounds = {}
        for col in (0, 1):
            ws = info['cols'][col]
            if not ws:
                continue
            x0 = max(rect.x0, min(w['x0'] for w in ws) - 6)
            x1 = min(rect.x1, max(w['x1'] for w in ws) + 6)
            y_max = max(w['y1'] for w in ws)
            col_bounds[col] = (x0, x1, y_max)
        # Next matched row in the same column sets the crop bottom.
        by_col = {0: [], 1: []}
        for row in rlist:
            m = matches.get(row[0])
            if m:
                by_col[m['col']].append((m['y0'], row[0], m))
        next_y = {}
        for col in (0, 1):
            arr = sorted(by_col[col], key=lambda t: t[0])
            for i, (_, ord_no, m) in enumerate(arr):
                col_bounds_c = col_bounds.get(col)
                x0 = col_bounds_c[0] if col_bounds_c else rect.x0
                x1 = col_bounds_c[1] if col_bounds_c else rect.x1
                y_max = col_bounds_c[2] if col_bounds_c else rect.y1
                top = max(rect.y0, m['y0'] - 4)
                if i + 1 < len(arr):
                    bottom = max(m['y1'] + 2, arr[i + 1][0] - 3)
                else:
                    bottom = min(rect.y1, y_max + 4)
                bottom = min(rect.y1, max(bottom, m['y1'] + 2))
                if bottom - top < 20:
                    bottom = min(rect.y1, top + 20)
                boxes[str(ord_no)] = [
                    pg,
                    round((x0 - rect.x0) / W, 4),
                    round((top - rect.y0) / H, 4),
                    round((x1 - rect.x0) / W, 4),
                    round((bottom - rect.y0) / H, 4),
                ]
        for row in rlist:
            if row[0] in matches:
                continue
            unmatched.append((pg, row[0], row[3]))
            # Fallback: show the whole source page so the owner can still find it.
            boxes[str(row[0])] = [pg, 0, 0, 1, 1]
            full_pages.append(row[0])

    result = {
        'version': 1,
        'source': 'Samson, Kapampangan Dictionary (2011)',
        'pdf': '/bergano/Kapampangan_Dictionary.pdf',
        'pages': len(doc),
        'total': len(page_by_ord),
        'matched': matched_total,
        'matchedPercent': round(matched_total / max(1, len(page_by_ord)) * 100, 1),
        'fallbackPages': len(full_pages),
        'boxes': boxes,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, 'w') as f:
        json.dump(result, f, separators=(',', ':'))
    print('wrote', OUT_PATH, os.path.getsize(OUT_PATH), 'bytes')
    print('total', result['total'], 'matched', result['matched'],
          f"({result['matchedPercent']}%)", 'fallback', result['fallbackPages'])
    if os.environ.get('SHOW_UNMATCHED'):
        print('unmatched:', unmatched[:80])


if __name__ == '__main__':
    main()
