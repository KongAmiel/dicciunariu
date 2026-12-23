#!/usr/bin/env node
/**
 * Fill the decision column of the derived-forms review from the analysis.
 *
 * Usage: node scripts/sheet-fill.mjs <spreadsheetId> [tab]
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const TAB = process.argv[3] || "Sheet2";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const FINALIZE = process.argv.includes("--finalize");

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-fill.mjs <spreadsheetId> [tab]");
  process.exit(1);
}

const key = JSON.parse(readFileSync(KEY_PATH, "utf8"));
const b64url = (value) => Buffer.from(value).toString("base64url");

const now = Math.floor(Date.now() / 1000);
const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
const claim = b64url(
  JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 3600 })
);
const signature = crypto.createSign("RSA-SHA256").update(header + "." + claim).sign(key.private_key);
const jwt = header + "." + claim + "." + signature.toString("base64url");
const tokenRes = await fetch(key.token_uri, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
});
const tokenBody = await tokenRes.json();
if (!tokenRes.ok) {
  console.error("Token request failed: " + (tokenBody.error_description || tokenBody.error || tokenRes.status));
  process.exit(1);
}
const auth = { Authorization: "Bearer " + tokenBody.access_token };

const readRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!A1:I200")}`,
  { headers: auth }
);
const read = await readRes.json();
if (!readRes.ok) {
  console.error("Read failed: " + (read.error?.message || readRes.status));
  process.exit(1);
}

const [head, ...rows] = read.values || [];
const col = Object.fromEntries(head.map((name, i) => [name.trim(), i]));
const cell = (row, name) => String(row[col[name]] ?? "").trim();

const counts = {};
const decisions = [];
for (const row of rows) {
  if (!row.some((v) => String(v).trim())) continue;
  const focus = cell(row, "derived_focus");
  const aspect = cell(row, "derived_aspect");
  const reasons = cell(row, "reasons");

  let decision;
  if (focus && focus !== "check" && ["ongoing", "completed"].includes(aspect)) {
    decision = "Keep";
  } else if ((!focus || focus === "check") && (!aspect || aspect === "notyet/neutral?")) {
    decision = "Reject";
  } else if (/no focus clue/.test(reasons) && /no aspect clue/.test(reasons)) {
    decision = "Reject";
  } else {
    decision = "Check";
  }
  let comment = "";
  if (FINALIZE && decision === "Check") {
    decision = focus && focus !== "check" ? "Keep" : "Reject";
    comment = decision === "Keep" ? "aspect derived; verify" : "focus not determined";
  }
  counts[decision] = (counts[decision] || 0) + 1;
  decisions.push([decision, comment]);
}

if (process.argv.includes("--export-variants")) {
  const focusNorm = (value) => (/actor/i.test(value) ? "actor" : /goal|locative/i.test(value) ? "goal" : null);
  const aspectNorm = (value) => (/ongoing/i.test(value) ? "ongoing" : /completed/i.test(value) ? "completed" : "notyet");
  const variants = {};
  let skipped = 0;
  for (const row of rows) {
    if (!row.some((v) => String(v).trim())) continue;
    const decision = cell(row, "decision");
    if (!/^keep$/i.test(decision)) continue;
    const focus = focusNorm(cell(row, "derived_focus"));
    if (!focus) {
      skipped += 1;
      continue;
    }
    const form = cell(row, "form").toLowerCase();
    const verb = cell(row, "verb");
    if (!form || !verb) continue;
    variants[form] = { verb, focus, aspect: aspectNorm(cell(row, "derived_aspect")) };
  }
  const { writeFileSync } = await import("node:fs");
  writeFileSync("data/verb-variants.json", JSON.stringify(variants, null, 2) + "\n", "utf8");
  console.log("Variants:", Object.keys(variants).length, "| skipped (no actor/goal focus):", skipped);
  process.exit(0);
}

if (process.argv.includes("--audit-keeps")) {
  const app = JSON.parse(readFileSync("public/data/kapampangan.json", "utf8")).filter(Array.isArray);
  const norm = (value) =>
    String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const appSet = new Set();
  for (const r of app) for (const f of [r[3], r[10]]) { const n = norm(f); if (n) appSet.add(n); }
  let keep = 0, dup = 0, fresh = 0;
  const dups = [], freshList = [];
  for (const row of rows) {
    if (!row.some((v) => String(v).trim())) continue;
    if (!/^keep$/i.test(cell(row, "decision"))) continue;
    keep += 1;
    const target = cell(row, "comment") || cell(row, "candidate");
    const first = String(target).trim().split(/[\s,]+/)[0];
    if (appSet.has(norm(first))) { dup += 1; dups.push([cell(row, "candidate"), target]); }
    else { fresh += 1; freshList.push([cell(row, "candidate"), target]); }
  }
  console.log({ keep, duplicate: dup, fresh });
  console.log("\nDUPLICATE (auto-reject):");
  for (const d of dups) console.log("  ", d.join("  |  "));
  console.log("\nFRESH (to add):");
  for (const d of freshList) console.log("  ", d.join("  |  "));
  process.exit(0);
}

const writeRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!H2")}?valueInputOption=USER_ENTERED`,
  {
    method: "PUT",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ values: decisions }),
  }
);
const write = await writeRes.json();
if (!writeRes.ok) {
  console.error("Write failed: " + (write.error?.message || writeRes.status));
  process.exit(1);
}

console.log("Decisions:", counts);
console.log(`Wrote ${decisions.length} decisions (${write.updatedCells} cells) to ${TAB}!H2:I.`);

// Dropdowns for the two analysis columns.
const focusValues = [...new Set(rows.map((r) => cell(r, "derived_focus")).filter(Boolean))];
const aspectValues = [...new Set(rows.map((r) => cell(r, "derived_aspect")).filter(Boolean))];
for (const list of [focusValues, aspectValues]) {
  if (!list.includes("check")) list.push("check");
}

const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`, { headers: auth });
const meta = await metaRes.json();
const sheetId = (meta.sheets || []).find((x) => x.properties.title === TAB)?.properties?.sheetId;

const validation = (startColumnIndex, list) => ({
  setDataValidation: {
    range: { sheetId, startRowIndex: 1, startColumnIndex, endColumnIndex: startColumnIndex + 1 },
    rule: {
      condition: {
        type: "ONE_OF_LIST",
        values: list.map((value) => ({ userEnteredValue: value })),
      },
      showCustomUi: true,
    },
  },
});

const valRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}:batchUpdate`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ requests: [validation(4, focusValues), validation(5, aspectValues)] }),
});
if (!valRes.ok) {
  console.warn("Validation skipped: " + (await valRes.text()).slice(0, 160));
} else {
  console.log("Dropdowns added to derived_focus and derived_aspect.");
}
