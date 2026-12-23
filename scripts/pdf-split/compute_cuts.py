import pymupdf as fitz
import numpy as np
import json, math, sys

from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
PDF = str(ROOT / 'data/source/samson/samson-2011.pdf')
OUTDIR = ROOT / 'data/source/samson'
SCALE = 2.0  # 144 dpi / 72

INTRO = [79,149,223,273,291,305,345,367,373,383,451,491,503,507,515,579,581,597,697,819]

# pages in dictionary part to keep whole (single-column tails, blanks)
KEEP = [78,222,304,343,344,365,366,371,372,382,450,489,490,501,502,506,578,580,
        596,696,792,809,810,818,823,824,830,832]

doc = fitz.open(PDF)


def rule_groups(ink):
    """Return list of (y0,y1) groups of horizontal-rule rows."""
    h, w = ink.shape
    K = max(20, int(0.33 * w))
    cs = np.cumsum(ink.astype(np.int32), axis=1)
    # length K window sums, for windows fully inside
    win = cs[:, K-1:] - np.concatenate([np.zeros((h, 1), dtype=np.int32), cs[:, :-K]], axis=1)
    rows = (win >= K).any(axis=1)
    ys = np.where(rows)[0]
    grps = []
    if len(ys):
        s = prev = ys[0]
        for y in ys[1:]:
            if y <= prev + 2:
                prev = y
            else:
                grps.append((int(s), int(prev)))
                s = prev = y
        grps.append((int(s), int(prev)))
    return grps


def line_bands(ink, top, bottom, x0, x1):
    h, w = ink.shape
    rowsum = ink[:, x0:x1].sum(axis=1)
    active = rowsum > 3
    active[:top] = False
    active[bottom:] = False
    bands = []
    ys = np.where(active)[0]
    if len(ys) == 0:
        return bands
    s = prev = ys[0]
    for y in ys[1:]:
        if y <= prev + 2:  # bridge up to 2 blank rows
            prev = y
        else:
            if prev - s + 1 >= 4:
                bands.append((int(s), int(prev) + 1))
            s = prev = y
    if prev - s + 1 >= 4:
        bands.append((int(s), int(prev) + 1))
    return bands


def band_runs(band, min_area=6):
    """Runs of x columns with ink in band; returns (x0,x1,area) inclusive-exclusive."""
    colsum = band.sum(axis=0)
    nz = colsum > 0
    runs = []
    xs = np.where(nz)[0]
    if len(xs) == 0:
        return runs
    s = prev = xs[0]
    for x in xs[1:]:
        if x == prev + 1:
            prev = x
        else:
            area = int(colsum[s:prev+1].sum())
            if area >= min_area:
                runs.append((int(s), int(prev) + 1, area))
            s = prev = x
    area = int(colsum[s:prev+1].sum())
    if area >= min_area:
        runs.append((int(s), int(prev) + 1, area))
    return runs


def line_columns(band, W, gap_min_pt=4.5, min_area=6):
    """Find left/right column extents for a text-line band.
    Returns (L_end_px, R_start_px, gap_pt) or None if not a two-column line."""
    h, w = band.shape
    runs = band_runs(band, min_area)
    if len(runs) < 2:
        return None
    # ink exists far left and far right?
    left_lim = int(0.33 * w)
    right_lim = int(0.62 * w)
    has_left = any(r[1] <= left_lim for r in runs)
    has_right = any(r[0] >= right_lim for r in runs)
    if not (has_left and has_right):
        return None
    best = None
    for i in range(len(runs) - 1):
        g0 = runs[i][1]
        g1 = runs[i+1][0]
        gw = g1 - g0
        if gw <= 0:
            continue
        mid = (g0 + g1) / 2.0 / w
        if not (0.30 <= mid <= 0.70):
            continue
        if gw < gap_min_pt * SCALE:
            continue
        if best is None or gw > best[0]:
            best = (gw, g0, g1)
    if best is None:
        return None
    return (float(best[1]), float(best[2]), best[0] / SCALE)


def analyse_page(p1):
    page = doc[p1-1]
    W, H = page.rect.width, page.rect.height
    pix = page.get_pixmap(dpi=144, colorspace=fitz.csGRAY)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)
    ink = arr < 140
    h, w = ink.shape
    grps = rule_groups(ink)
    top_rule = None
    bot_rule = None
    for a, b in grps:
        if b < 0.16 * h:
            top_rule = (a, b) if top_rule is None else (min(top_rule[0], a), max(top_rule[1], b))
        if a > 0.84 * h:
            if bot_rule is None:
                bot_rule = (a, b)
    top = (top_rule[1] + 4) if top_rule else 6
    bottom = (bot_rule[0] - 4) if bot_rule else h - 6
    x0, x1 = 8, w - 8
    bands = line_bands(ink, top, bottom, x0, x1)

    info = {
        'p': p1, 'W': W, 'H': H, 'wpx': w, 'hpx': h,
        'top_rule': top_rule, 'bot_rule': bot_rule, 'body_top': top / SCALE,
        'body_bottom': bottom / SCALE, 'nbands': len(bands),
    }

    if p1 in INTRO:
        # classify bands as two-column (entry) vs other (essay/heading)
        band_cls = []
        for (ya, yb) in bands:
            band = ink[ya:yb, :]
            lc = line_columns(band, W, gap_min_pt=5.0)
            band_cls.append((ya, yb, lc))
        # find first band such that it is two-column and at least 2 of next 3 are two-column
        y_entries = None
        for i, (ya, yb, lc) in enumerate(band_cls):
            if lc is None:
                continue
            nxt = [c[2] is not None for c in band_cls[i:i+4]]
            if sum(nxt) >= min(3, len(nxt)):
                y_entries = ya
                ent_start_idx = i
                break
        if y_entries is None:
            info['error'] = 'no entry block found'
            return info
        # last text band above y_entries (not necessarily immediate band; could be heading gap)
        prev = [c for c in band_cls if c[1] <= y_entries]
        y_essay_end = prev[-1][1] if prev else top
        y_split_px = (y_essay_end + y_entries) / 2.0
        info['y_entries'] = y_entries / SCALE
        info['y_essay_end'] = y_essay_end / SCALE
        info['y_split'] = y_split_px / SCALE
        info['essay_gap_pt'] = (y_entries - y_essay_end) / SCALE
        # entry gutter from bands at/after y_entries
        Lmax = -1.0; Rmin = w + 1.0; ng = 0; min_gap = None
        for i in range(ent_start_idx, len(band_cls)):
            ya, yb, lc = band_cls[i]
            if lc is None:
                continue
            L, R, g = lc
            if g >= 5.0:
                Lmax = max(Lmax, L); Rmin = min(Rmin, R)
                ng += 1
                min_gap = g if min_gap is None else min(min_gap, g)
        info['Lmax'] = Lmax / SCALE
        info['Rmin'] = Rmin / SCALE
        info['gap_width'] = (Rmin - Lmax) / SCALE
        info['cut'] = (Lmax + Rmin) / 2.0 / SCALE
        info['n_lines'] = ng
        info['min_line_gap'] = min_gap
        info['type'] = 'intro'
        return info

    # normal page (or kept whole): compute line-based gutter
    Lmax = -1.0; Rmin = w + 1.0; ng = 0; min_gap = None; max_gap = 0
    quals = []
    for (ya, yb) in bands:
        band = ink[ya:yb, :]
        lc = line_columns(band, W, gap_min_pt=4.5)
        if lc is None:
            continue
        L, R, g = lc
        Lmax = max(Lmax, L); Rmin = min(Rmin, R); ng += 1
        min_gap = g if min_gap is None else min(min_gap, g)
        max_gap = max(max_gap, g)
        quals.append((ya/SCALE, L/SCALE, R/SCALE, g))
    info['n_lines'] = ng
    info['min_line_gap'] = min_gap
    info['max_line_gap'] = max_gap
    if ng:
        info['Lmax'] = Lmax / SCALE
        info['Rmin'] = Rmin / SCALE
        info['gap_width'] = (Rmin - Lmax) / SCALE
        info['cut'] = (Lmax + Rmin) / 2.0 / SCALE
    else:
        info['error'] = 'no two-column lines'
    info['type'] = 'split' if (p1 not in KEEP and p1 >= 11 and p1 <= 832) else 'keep'
    return info


results = {}
only = None
if len(sys.argv) > 1:
    only = [int(x) for x in sys.argv[1:]]
for p1 in (only if only else range(11, 833)):
    info = analyse_page(p1)
    results[p1] = info
    if info.get('type') == 'intro':
        print(f"p{p1} INTRO cut={info.get('cut',-1):.1f} gap={info.get('gap_width',-1):.1f} L={info.get('Lmax',-1):.1f} R={info.get('Rmin',-1):.1f} y_split={info.get('y_split',-1):.1f} essay_bot={info.get('y_essay_end',-1):.1f} ent_top={info.get('y_entries',-1):.1f} n={info.get('n_lines')} minG={info.get('min_line_gap')}")
    elif info.get('type') == 'split' and (info.get('error') or info.get('gap_width', 0) < 5 or info.get('gap_width', 0) > 60):
        print(f"p{p1} SPLIT-WARN cut={info.get('cut',-1):.1f} gap={info.get('gap_width',-1):.1f} L={info.get('Lmax',-1):.1f} R={info.get('Rmin',-1):.1f} n={info.get('n_lines')} err={info.get('error')}")

with open(OUTDIR / 'cuts_line.json', 'w') as f:
    json.dump({str(k): v for k, v in results.items()}, f, indent=0)
print('saved', len(results))
doc.close()
