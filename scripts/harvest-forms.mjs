#!/usr/bin/env node
/**
 * Harvest printed word forms from dictionary entries.
 *
 * For each checked verb in the sentence lexicon, read its dictionary entry,
 * take every word in the definitions, and keep the ones that share a long
 * contiguous stem with the printed headword. No form is invented: every
 * candidate is copied from the entry text.
 *
 * Usage:
 *   node scripts/harvest-forms.mjs            # all lexicon verbs
 *   node scripts/harvest-forms.mjs 6309 4951  # specific entry numbers
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { VERBS } from "../src/translator/lexicon.js";

const rows = JSON.parse(readFileSync(new URL("../public/data/kapampangan.json", import.meta.url), "utf8"));
const byOrd = new Map(rows.filter(Array.isArray).map((row) => [String(row[0]), row]));

const MIN_STEM = 4;

const strip = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "");

function longestCommon(a, b) {
  for (let len = Math.min(a.length, b.length); len >= MIN_STEM; len -= 1) {
    for (let i = 0; i + len <= a.length; i += 1) {
      const sub = a.slice(i, i + len);
      if (b.includes(sub)) return sub;
    }
  }
  return "";
}

const wanted = process.argv.slice(2).filter((a) => /^\d+$/.test(a));
const verbs = Object.entries(VERBS).filter(([, v]) => (wanted.length ? wanted.includes(String(v.entry)) : true));

const out = [];
for (const [key, verb] of verbs) {
  if (verb.entry == null) {
    console.log(`${key}: no dictionary entry linked`);
    continue;
  }
  const row = byOrd.get(String(verb.entry));
  if (!row) {
    console.log(`${key}: entry ${verb.entry} not found`);
    continue;
  }
  const headword = String(row[3] || "");
  const kForm = String(row[10] || "");
  const defs = (Array.isArray(row[6]) ? row[6] : []).join(" ");
  const tokens = [...new Set(defs.match(/[\p{L}\u0300-\u036f'-]+/gu) || [])];

  const seen = new Set();
  const candidates = [];
  for (const token of tokens) {
    const n = strip(token);
    if (!n || n === strip(headword) || n === strip(kForm)) continue;
    const stem = Math.max(longestCommon(n, strip(headword)).length, longestCommon(n, strip(kForm)).length);
    if (stem < MIN_STEM || seen.has(n)) continue;
    seen.add(n);
    candidates.push(token);
  }

  out.push({ verb: key, entry: verb.entry, headword, k: kForm, candidates });
  console.log(`\n#${verb.entry} ${headword}${kForm && kForm !== headword ? " (" + kForm + ")" : ""} [${key}]`);
  console.log("  " + (candidates.join(", ") || "(none)"));
}

mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/harvested-forms.json", import.meta.url), JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`\nWritten data/harvested-forms.json (${out.length} verbs).`);
