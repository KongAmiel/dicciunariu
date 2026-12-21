#!/usr/bin/env node
/**
 * Preview a Full-K orthography conversion of the dictionary headwords.
 * Does not modify the dictionary data.
 *
 * Output:
 *   review/full-k-diff.csv  entries whose alternate spelling would change
 *
 * Usage: node scripts/preview-full-k.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const rows = JSON.parse(readFileSync("public/data/kapampangan.json", "utf8")).filter(Array.isArray);

/*
 * Manual overrides for cases the letter rules cannot decide:
 * Spanish ñ/ll are /ny/ and /ly/; old Kapampangan ñ is the velar nasal /ng/.
 * Proper nouns and personal names keep their original spelling.
 */
const OVERRIDES = new Map(
  Object.entries({
    // The printed ñ in these native words is a variant/OCR of n.
    // Correct forms given by a native speaker:
    "Ñaman!": "Niáman!",
    "ñamas": "niamas",
    "gañid": "gánid"
  })
);

function convert(input) {
  const exact = OVERRIDES.get(input);
  if (exact) return exact;

  let s = String(input);
  s = s.replace(/qu(?=[ei])/gi, (m) => (m[0] === "Q" ? "K" : "k"));
  s = s.replace(/qu(?=[ao])/gi, (m) => (m[0] === "Q" ? "Kw" : "kw"));
  s = s.replace(/gu(?=[eiéí])/gi, (m) => (m[0] === "G" ? "G" : "g"));
  s = s.replace(/gü(?=[eiéí])/gi, (m) => (m[0] === "G" ? "G" : "g"));
  s = s.replace(/c(?=[aáàâoóòôuúùû])/gi, (m) => (m === "C" ? "K" : "k"));
  s = s.replace(/c(?=[eéèêiíìî])/gi, (m) => (m === "C" ? "S" : "s"));
  s = s.replace(/c(?=$|[^aeiouáéíóúàèìòùâêîôû])/gi, (m) => (m === "C" ? "K" : "k"));
  return s;
}

const csvField = (value) => {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

const diff = [];
for (const row of rows) {
  const headword = String(row[3] || "");
  const current = String(row[10] || "");
  // Explicit overrides win; otherwise proper nouns and personal names keep
  // their original spelling.
  const override = OVERRIDES.get(headword);
  const proposed = override ?? (/^[A-ZÑ]/.test(headword) ? current : convert(headword));
  if (proposed !== current) diff.push({ headword, current, proposed });
}

const groups = {
  "c/qu rules": diff.filter((d) => /[cq]/i.test(d.headword)),
  "ñ": diff.filter((d) => /ñ/i.test(d.headword)),
  "ll": diff.filter((d) => /ll/i.test(d.headword)),
  "gu/gü": diff.filter((d) => /g[uü]/i.test(d.headword)),
  "other": []
};
groups.other = diff.filter((d) => !Object.values(groups).flat().includes(d));

console.log(`entries: ${rows.length}`);
console.log(`alternate spelling changes: ${diff.length}`);
for (const [name, list] of Object.entries(groups)) {
  if (name === "other") continue;
  console.log(`  ${name}: ${list.length}`);
}

mkdirSync("review", { recursive: true });
const csv = ["headword,current_alternate,proposed_full_k"];
for (const d of diff) csv.push([d.headword, d.current, d.proposed].map(csvField).join(","));
writeFileSync("review/full-k-diff.csv", csv.join("\r\n") + "\r\n", "utf8");
console.log("written: review/full-k-diff.csv");
