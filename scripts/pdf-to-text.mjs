// Turns the source PDF into plain text parts that scripts/extract-book.mjs reads.
//
//   node scripts/pdf-to-text.mjs
//
// Input:  data/source/samson/samson-2011.pdf  (835 pages)
// Output: data/source/samson/book_part01.txt ... book_part06.txt
//
// Layout facts taken from the PDF text layer:
//  - every page has two columns; the column with the smaller centre x comes first
//  - the running head sits in the top 45 points and is dropped
//  - the footer sits in the bottom 40 points and is dropped
//  - entry paragraphs are outdented: the first line starts about 17 points left
//    of the continuation lines, and the side swaps on odd and even pages
// So each line is written with a small indent (6 spaces) when it starts a new
// entry, and flush left when it continues the previous entry.
import fs from 'node:fs';
import path from 'node:path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF = path.resolve('data/source/samson/samson-2011.pdf');
const OUT_DIR = path.resolve('data/source/samson');
const PARTS = 6;

const data = new Uint8Array(fs.readFileSync(PDF));
const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;

const HEAD_TOP = 45; // drop everything closer than this to the top edge
const FOOT = 40; // and this to the bottom edge
const LINE_TOL = 2.6; // items within this many points share a line
const INDENT = 7; // entry lines start at least this far left of continuations

const isLetterHead = (s) => /^([A-ZÑ]{1,2})\s+\1$/i.test(s.trim());
const isDropLine = (s) => {
  const t = s.trim();
  if (!t) return true;
  if (/^\d{1,4}$/.test(t)) return true;
  if (/^kapampangan dictionary$/i.test(t)) return true;
  if (/^kapampangan\s+d\s*i\s*c\s*t\s*i\s*o\s*n\s*a\s*r\s*y$/i.test(t)) return true;
  return false;
};

// The gutter is the widest empty strip of the page near the middle. It is not
// always at width/2: the two columns are not the same width.
function gutter(items, width) {
  // Only the start of each run: a wide definition crosses the gutter, but
  // the column margins are an empty strip of starts.
  const bins = new Uint8Array(Math.ceil(width) + 2);
  for (const it of items) {
    const x = Math.round(it.transform[4]);
    if (x >= 0 && x < bins.length) bins[x] = 1;
  }
  const lo = Math.floor(width * 0.35);
  const hi = Math.ceil(width * 0.72);
  let best = null;
  let run = null;
  for (let x = lo; x <= hi; x++) {
    if (!bins[x]) {
      if (run === null) run = x;
      if (best === null || x - run > best[1] - best[0]) best = [run, x];
    } else {
      run = null;
    }
  }
  if (best && best[1] - best[0] >= 4) return (best[0] + best[1]) / 2;
  return width / 2;
}

function columnLines(items, width, midOverride) {
  const mid = midOverride ?? gutter(items, width);
  const cols = [[], []];
  for (const it of items) {
    if (!it.str) continue;
    const x = it.transform[4];
    const w = it.width || 0;
    const y = it.transform[5];
    const c = x < mid ? 0 : 1;
    cols[c].push({ x0: x, x1: x + w, y, s: it.str });
  }
  const out = [];
  for (const col of cols) {
    col.sort((a, b) => b.y - a.y || a.x0 - b.x0);
    const lines = [];
    for (const it of col) {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line.y - it.y) <= LINE_TOL) {
        line.items.push(it);
      } else {
        lines.push({ y: it.y, items: [it] });
      }
    }
    for (const line of lines) {
      line.items.sort((a, b) => a.x0 - b.x0);
      let text = '';
      let prev = null;
      for (const it of line.items) {
        if (prev) {
          const gap = it.x0 - prev.x1;
          // The text layer often puts a word in its own run when the font
          // changes, so a small gap still means two words. Never split inside,
          // and never glue after a comma.
          const needSpace =
            gap > 0.45 ||
            (/[a-zà-ÿ]$/i.test(text) && /^[A-ZÀ-Þ]/.test(it.str)) ||
            (/[,;:.]$/.test(text) && !/^[)\].,;:!?]/.test(it.str));
          if (needSpace && !text.endsWith(' ')) text += ' ';
        }
        text += it.s;
        prev = it;
      }
      out.push({ col: cols.indexOf(col), x0: line.items[0].x0, y: line.y, text: text.replace(/\s+/g, ' ').trim() });
    }
  }
  return out;
}

// The continuation lines are the most common line start in a column.
function continuationMargin(lines) {
  const votes = new Map();
  for (const l of lines) {
    const k = Math.round(l.x0);
    votes.set(k, (votes.get(k) || 0) + 1);
  }
  let best = null;
  for (const [x, n] of votes) if (best === null || n > best.n) best = { x, n };
  return best ? best.x : 0;
}

// One gutter for the whole book. The layout is fixed: entry lines start at
// about x=228 in the right column, and the left column's runs can begin as far
// right as x=224, so the boundary sits just below 228.
const firstPage = await doc.getPage(1);
const GUTTER_MID = firstPage.getViewport({ scale: 1 }).width * 0.484;
console.log('gutter:', GUTTER_MID.toFixed(1));

const pages = [];
for (let n = 1; n <= doc.numPages; n++) {
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  const items = tc.items.filter((it) => {
    if (!it.str || !it.str.trim()) return false;
    const y = it.transform[5];
    return y < vp.height - HEAD_TOP && y > FOOT;
  });
  const lines = columnLines(items, vp.width, GUTTER_MID).filter((l) => !isDropLine(l.text) && !isLetterHead(l.text));
  const rows = [];
  for (const col of [0, 1]) {
    const colLines = lines.filter((l) => l.col === col);
    if (!colLines.length) continue;
    // The running head is the first line of the column: a short word group with
    // no punctuation, set well above the body. It is not always inside the top
    // 45 points, so drop it by shape as well as by position.
    const head = colLines[0];
    const next = colLines[1];
    if (
      head &&
      next &&
      head.y - next.y > 18 &&
      !/[.,;:!?]/.test(head.text) &&
      head.text.split(/\s+/).length <= 3
    ) {
      colLines.shift();
    }
    const cont = continuationMargin(colLines);
    for (const l of colLines) {
      const starts = l.x0 < cont - INDENT;
      rows.push({ page: n, text: l.text, starts });
    }
  }
  pages.push({ page: n, rows });
  if (n % 100 === 0) console.log('page', n);
}

// Split at page boundaries into equal parts.
const per = Math.ceil(pages.length / PARTS);
for (let p = 0; p < PARTS; p++) {
  const slice = pages.slice(p * per, (p + 1) * per);
  const out = [];
  for (const pg of slice) {
    out.push(`<<<PAGE ${pg.page}>>>`);
    for (const r of pg.rows) out.push((r.starts ? '      ' : '') + r.text);
  }
  const file = path.join(OUT_DIR, `book_part0${p + 1}.txt`);
  fs.writeFileSync(file, out.join('\n') + '\n');
  console.log(file, (fs.statSync(file).size / 1024).toFixed(0) + ' KB', slice.length + ' pages');
}
console.log('done', doc.numPages, 'pages');
