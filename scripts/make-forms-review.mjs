#!/usr/bin/env node
/**
 * Turn data/harvested-forms.json into a review CSV with proposed analyses.
 * The proposals are hints only; the owner fills the decision column.
 *
 * Usage: node scripts/make-forms-review.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const harvested = JSON.parse(readFileSync(new URL("../data/harvested-forms.json", import.meta.url), "utf8"));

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

const PREFIXES = [
  "makapag", "makipag", "mipag", "magpa", "mangpa", "manga", "panga", "maca",
  "maka", "maki", "miki", "paki", "mipa", "mica", "mika", "mag", "mig", "meg",
  "meng", "mam", "man", "mang", "ma", "mi", "m", "na", "ni", "ka", "pa", "i",
  "pi", "pe", "me", "ki",
];

function proposed(form, headword) {
  const f = strip(form);
  const h = strip(headword);
  const stem = longestCommon(f, h);
  const at = stem ? f.indexOf(stem) : -1;
  const prefix = at > 0 ? f.slice(0, at) : "";
  const suffix = at >= 0 ? f.slice(at + stem.length) : "";
  const known = PREFIXES.find((p) => f.startsWith(p)) || "";
  const redup = /^([^aeiou]*[aeiou])\1/.test(f);

  const notes = [];
  if (redup) notes.push("ongoing (CV reduplication)");

  let focus = "check";
  if (/^(m|ma|mag|mig|meg|mang|mam|man|meng)/.test(f) || known === "m") focus = "actor focus";
  else if (/^i/.test(f) || suffix.startsWith("an")) focus = "goal/locative focus";
  else if (/^(maka|maki|meki|paka)/.test(f)) focus = "ability/with";
  else if (/^ka/.test(f) && /an$/.test(f)) focus = "abstract noun";

  let aspect = "check";
  if (redup) aspect = "ongoing";
  else if (/^(mig|meg|meng|min|nin|pin|kin|in)/.test(f) || /in/.test(f.slice(1, 4))) aspect = "completed?";
  else if (/^(ma|maka|maki|meki|ka)/.test(f)) aspect = "state/ability";
  else if (/^m/.test(f)) aspect = "not-yet/neutral?";

  if (known) notes.push("prefix " + known + "-");
  if (suffix) notes.push("suffix -" + suffix);
  if (!stem) notes.push("no shared stem");

  return {
    stem,
    affix: (prefix ? prefix + "-" : "") + "…" + (suffix ? "-" + suffix : ""),
    analysis: `${focus} · ${aspect}`,
    note: notes.join("; "),
  };
}

const header = ["verb", "entry", "headword", "form", "shared_stem", "proposed_affix", "proposed_focus_aspect", "decision", "comment"];
const lines = [header.join(",")];
const escape = (value) => {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

for (const item of harvested) {
  for (const form of item.candidates) {
    const p = proposed(form, item.headword);
    const comment = item.verb === "go" ? "SUSPECT: the go entry link in the lexicon points to bale (#1136)" : p.note;
    lines.push(
      [item.verb, item.entry, item.headword, form, p.stem, p.affix, p.analysis, "", comment].map(escape).join(",")
    );
  }
}

const out = new URL("../data/forms-review.csv", import.meta.url);
writeFileSync(out, lines.join("\r\n") + "\r\n", "utf8");
console.log(`Wrote data/forms-review.csv: ${lines.length - 1} rows.`);
