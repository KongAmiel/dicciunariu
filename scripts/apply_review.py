#!/usr/bin/env python3
"""Apply review-sheet decisions to public/data/kapampangan.json (fuzzy mapping).

The sheet was generated from the raw scrape (11,256 entries), while the JSON has
10,997 merged entries. Entry numbers therefore do not line up exactly. This
script maps each sheet row to a JSON entry by headword (and page when needed),
then applies the approved token replacement to the `k` headword field or to the
definitions, whichever contains the token.

It never modifies the headword in field 3 and never writes in place: with
--write it produces public/data/kapampangan.reviewed.json plus CSV reports.

Usage: python3 scripts/apply_review.py [--write]
"""
import collections
import csv
import json
import os
import re
import sys
import unicodedata

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = "/home/kongamiel/Downloads/Media Dictionary/Bergaño review sheet - corrected.xlsx"
DATA = os.path.join(ROOT, "public", "data", "kapampangan.json")
OUT = os.path.join(ROOT, "public", "data", "kapampangan.reviewed.json")
CONFLICTS = os.path.join(ROOT, "review", "apply-conflicts.csv")
DIFFS = os.path.join(ROOT, "review", "apply-diffs.csv")
WRITE = "--write" in sys.argv

# Same letter rules used by scripts/preview-full-k.mjs.
def convert(text):
    s = str(text or "")
    s = re.sub(r"qu(?=[ei])", "k", s, flags=re.I)
    s = re.sub(r"qu(?=[ao])", "kw", s, flags=re.I)
    s = re.sub(r"gu(?=[eiéí])", "g", s, flags=re.I)
    s = re.sub(r"gü(?=[eiéí])", "g", s, flags=re.I)
    s = re.sub(r"c(?=[aáàâoóòôuúùû])", "k", s, flags=re.I)
    s = re.sub(r"c(?=[eéèêiíìî])", "s", s, flags=re.I)
    s = re.sub(r"c(?=$|[^aeiouáéíóúàèìòùâêîôû])", "k", s, flags=re.I)
    s = s.replace("ñ", "ng").replace("Ñ", "NG")
    s = s.replace("ll", "ly").replace("Ll", "Ly").replace("LL", "LY")
    return s


def norm(text):
    text = unicodedata.normalize("NFD", str(text or ""))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", text)).strip()


def as_int(value):
    try:
        return int(float(str(value).strip()))
    except (TypeError, ValueError):
        return None


rows = json.load(open(DATA, encoding="utf-8"))
entries = [r for r in rows if isinstance(r, list)]

# normalized headword -> entries (both the printed form and the K form)
index = collections.defaultdict(list)
for entry in entries:
    for field in (3, 10):
        key = norm(entry[field] if len(entry) > field else "")
        if key:
            index[key].append(entry)

wb = openpyxl.load_workbook(SHEET, read_only=True, data_only=True)

stats = collections.Counter()
conflicts = []
diffs = []
applied = set()
changed_entries = set()

for sheet_name in ("Review", "Underline review"):
    if sheet_name not in wb.sheetnames:
        continue
    sheet = wb[sheet_name]
    sheet_rows = sheet.iter_rows(values_only=True)
    header = next(sheet_rows, None)
    if not header:
        continue
    col = {name: i for i, name in enumerate(header) if name}

    for r in sheet_rows:
        if not any(v is not None for v in r):
            continue

        decision = str(r[col["Decision"]] or "").strip()
        if decision not in ("Approve", "Change"):
            stats["skipped (not approved)"] += 1
            continue

        token = str(r[col["printed_token"]] or "")
        suggested = str(r[col["suggested_form"]] or "")
        comment = str(r[col["Comment"]] or "").strip()
        replacement = suggested if decision == "Approve" else comment

        if not token:
            stats["empty token"] += 1
            continue
        if not replacement or replacement == token:
            stats["no-op"] += 1
            continue

        key = (str(r[col["entry"]]), token, replacement)
        if key in applied:
            stats["duplicate decision"] += 1
            continue
        applied.add(key)

        entry_headword = str(r[col["entry_headword"]] or "")
        page = as_int(r[col["page"]])
        if entry_headword in ("", "None"):
            entry_headword = token

        candidates = {str(e[0]): e for e in index.get(norm(entry_headword), [])}.values()
        candidates = list(candidates)
        if len(candidates) > 1 and page is not None:
            on_page = [e for e in candidates if as_int(e[2]) == page]
            if on_page:
                candidates = on_page
        if not candidates:
            stats["entry not found"] += 1
            conflicts.append([r[col["entry"]], entry_headword, page, token, replacement, "entry not found", ""])
            continue
        if len(candidates) > 1:
            stats["ambiguous entry"] += 1
            conflicts.append([r[col["entry"]], entry_headword, page, token, replacement, f"ambiguous ({len(candidates)})", ", ".join(str(e[0]) for e in candidates[:6])])
            continue

        entry = candidates[0]
        ord_ = str(entry[0])

        # 1) the K headword field
        field_k = str(entry[10] or "") if len(entry) > 10 else ""
        token_k, replacement_k = convert(token), convert(replacement)
        if token_k and token_k in field_k:
            entry[10] = field_k.replace(token_k, replacement_k)
            stats["applied to headword"] += 1
            changed_entries.add(ord_)
            diffs.append([ord_, entry[3], "k", field_k, entry[10]])
            continue
        if token in field_k:
            entry[10] = field_k.replace(token, replacement)
            stats["applied to headword"] += 1
            changed_entries.add(ord_)
            diffs.append([ord_, entry[3], "k", field_k, entry[10]])
            continue

        # 2) the definitions
        defs = entry[6] if len(entry) > 6 and isinstance(entry[6], list) else []
        joined = "\n".join(str(d) for d in defs)
        if token in joined:
            entry[6] = [str(d).replace(token, replacement) for d in defs]
            stats["applied to definitions"] += 1
            changed_entries.add(ord_)
            diffs.append([ord_, entry[3], "d", token, replacement])
            continue
        if token_k and token_k in joined:
            entry[6] = [str(d).replace(token_k, replacement_k) for d in defs]
            stats["applied to definitions"] += 1
            changed_entries.add(ord_)
            diffs.append([ord_, entry[3], "d", token_k, replacement_k])
            continue

        stats["token not found"] += 1
        conflicts.append([r[col["entry"]], entry_headword, page, token, replacement, "token not found", f"k={field_k[:40]!r}"])

print(f"Sheet: {os.path.basename(SHEET)}")
for name, value in stats.most_common():
    print(f"  {name}: {value}")
print(f"Entries changed by per-entry decisions: {len(changed_entries)}")

# ---------------------------------------------------------------- global rules
# These tokens have no usable headword in the sheet. They are OCR/marker
# artifacts, so they are normalised across the whole dictionary instead.
GLOBAL_RULES = [
    ("marker '| |' -> '||'", re.compile(r"\| \|"), "||"),
    ("marker '| ]' -> '||'", re.compile(r"\| \]"), "||"),
    ("marker 'j |' -> '||'", re.compile(r"j \|"), "||"),
    ("page 'P.l.' -> 'P. 1.'", re.compile(r"\bP\.\s*[lI]\.?"), "P. 1."),
    ("page 'P.N' -> 'P. N.'", re.compile(r"\bP\.\s*(\d)\s*[,.]?"), r"P. \1."),
    ("'infinitve' -> 'infinitive'", re.compile(r"infinitve", re.I), lambda m: ("I" if m.group(0)[0].isupper() else "i") + "nfinitive"),
    ("'art.l' -> 'art. 1'", re.compile(r"art\.l"), "art. 1"),
    ("'Mentía' -> 'Manila'", re.compile(r"Mentía"), "Manila"),
    ("'Inabalanan,,' -> 'Inabalanan,'", re.compile(r"Inabalanan,,"), "Inabalanan,"),
    ("'ft.' -> 'n.'", re.compile(r"\bft\."), "n."),
]

global_counts = collections.Counter()
for entry in entries:
    defs = entry[6] if len(entry) > 6 and isinstance(entry[6], list) else []
    for i, definition in enumerate(defs):
        text = str(definition)
        for name, pattern, replacement in GLOBAL_RULES:
            updated = pattern.sub(replacement, text)
            if updated != text:
                global_counts[name] += len(pattern.findall(text))
                text = updated
        defs[i] = text

    # POS label: ft. is an OCR artifact for n.
    if len(entry) > 5 and str(entry[5]).strip() == "ft.":
        entry[5] = "n."
        global_counts["POS 'ft.' -> 'n.'"] += 1

print("\nGlobal rules:")
for name, value in global_counts.most_common():
    print(f"  {name}: {value}")


os.makedirs(os.path.dirname(CONFLICTS), exist_ok=True)
with open(CONFLICTS, "w", newline="", encoding="utf-8") as fh:
    writer = csv.writer(fh)
    writer.writerow(["entry", "entry_headword", "page", "token", "replacement", "problem", "detail"])
    writer.writerows(conflicts)
with open(DIFFS, "w", newline="", encoding="utf-8") as fh:
    writer = csv.writer(fh)
    writer.writerow(["ord", "word", "field", "before", "after"])
    writer.writerows(diffs)

print(f"\nConflicts: {len(conflicts)} -> {CONFLICTS}")
print(f"Diffs: {len(diffs)} -> {DIFFS}")

if WRITE:
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(rows, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"Written: {OUT}")
else:
    print("Dry run only. Re-run with --write to create the reviewed data file.")
