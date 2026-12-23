import pymupdf as fitz
import numpy as np
import json, os, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC_DIR = ROOT / 'data/source/samson'
DOCS = Path.home() / 'Documents'
PDF = str(SRC_DIR / 'samson-2011.pdf')
OUT = str(DOCS / 'Kapampangan_Dictionary_split_columns.pdf')
TMP = str(DOCS / 'Kapampangan_Dictionary_split_columns.tmp.pdf')

INTRO = [79,149,223,273,291,305,345,367,373,383,451,491,503,507,515,579,581,597,697,819]
manifest = json.load(open(SRC_DIR / 'column-cuts.json'))

doc = fitz.open(PDF)

# Pick a guaranteed blank pixel row nearest each intro's essay/entry midpoint.
ysplit = {}
for p in INTRO:
    page = doc[p-1]
    pix = page.get_pixmap(dpi=144, colorspace=fitz.csGRAY)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)
    ink = arr < 140
    mid = int(round(manifest[str(p)]['y_split'] * 2))
    sums = ink[:, 8:pix.width-8].sum(axis=1)
    best = None
    for r in range(max(0, mid-40), min(pix.height, mid+41)):
        if sums[r] == 0:
            d = abs(r - mid)
            if best is None or d < best[0]:
                best = (d, r)
    assert best is not None, p
    ysplit[p] = best[1] / 2.0

out = fitz.open()
out.set_metadata(doc.metadata)
layout = []
t0 = time.time()

for i in range(len(doc)):
    p1 = i + 1
    page = doc[i]
    r = page.rect
    W, H = r.width, r.height

    if 11 <= p1 <= 832:
        rec = manifest[str(p1)]
        if rec['type'] == 'keep':
            npage = out.new_page(width=W, height=H)
            npage.show_pdf_page(fitz.Rect(0, 0, W, H), doc, i)
            layout.append({'src': p1, 'kind': 'keep', 'out_start': len(out)})
        elif rec['type'] == 'intro':
            c = rec['cut']
            ys = ysplit[p1]
            # 1) essay page: normal full-width page, original height
            npage = out.new_page(width=W, height=H)
            npage.show_pdf_page(fitz.Rect(0, 0, W, ys), doc, i,
                                clip=fitz.Rect(0, 0, W, ys))
            # 2) left headword column page
            hh = H - ys
            npage = out.new_page(width=c, height=hh)
            npage.show_pdf_page(fitz.Rect(0, 0, c, hh), doc, i,
                                clip=fitz.Rect(0, ys, c, H))
            # 3) right headword column page
            npage = out.new_page(width=W - c, height=hh)
            npage.show_pdf_page(fitz.Rect(0, 0, W - c, hh), doc, i,
                                clip=fitz.Rect(c, ys, W, H))
            layout.append({'src': p1, 'kind': 'intro', 'cut': c, 'ysplit': ys,
                           'out_start': len(out) - 2})
        else:
            c = rec['cut']
            # left half
            npage = out.new_page(width=c, height=H)
            npage.show_pdf_page(fitz.Rect(0, 0, c, H), doc, i,
                                clip=fitz.Rect(0, 0, c, H))
            # right half
            npage = out.new_page(width=W - c, height=H)
            npage.show_pdf_page(fitz.Rect(0, 0, W - c, H), doc, i,
                                clip=fitz.Rect(c, 0, W, H))
            layout.append({'src': p1, 'kind': 'split', 'cut': c,
                           'out_start': len(out) - 1})
    else:
        npage = out.new_page(width=W, height=H)
        npage.show_pdf_page(fitz.Rect(0, 0, W, H), doc, i)
        layout.append({'src': p1, 'kind': 'keep', 'out_start': len(out)})

    if p1 % 100 == 0:
        print('page', p1, 'out', len(out), f'{time.time()-t0:.1f}s', flush=True)

out.save(TMP, deflate=True, garbage=3)
out.close()
doc.close()
os.replace(TMP, OUT)
json.dump({'intro_ysplit': {str(k): v for k, v in ysplit.items()},
           'layout': layout}, open(SRC_DIR / 'split-layout.json', 'w'))
print('saved', OUT, 'pages', len(layout), 'mtime', os.path.getmtime(OUT))
