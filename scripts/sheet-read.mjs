#!/usr/bin/env node
/**
 * Read the forms review from Google Sheets and summarise the decisions.
 *
 * Usage: node scripts/sheet-read.mjs <spreadsheetId>
 */
import crypto from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-read.mjs <spreadsheetId>");
  process.exit(1);
}

const key = JSON.parse(readFileSync(KEY_PATH, "utf8"));
const b64url = (value) => Buffer.from(value).toString("base64url");

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 3600 })
  );
  const signature = crypto.createSign("RSA-SHA256").update(header + "." + claim).sign(key.private_key);
  const jwt = header + "." + claim + "." + signature.toString("base64url");
  const res = await fetch(key.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error("Token request failed: " + (body.error_description || body.error || res.status));
  return body.access_token;
}

const token = await accessToken();
const res = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/Sheet1!A1:I400?majorDimension=ROWS`,
  { headers: { Authorization: "Bearer " + token } }
);
const json = await res.json();
if (!res.ok) {
  console.error("Read failed: " + (json.error?.message || res.status));
  process.exit(1);
}

const [header, ...rows] = json.values || [];
const col = Object.fromEntries(header.map((name, i) => [name.trim(), i]));
const cell = (row, name) => String(row[col[name]] ?? "").trim();

const counts = {};
const kept = [];
const checked = [];
for (const row of rows) {
  if (!row.some((v) => String(v).trim())) continue;
  const decision = cell(row, "decision") || "(blank)";
  counts[decision] = (counts[decision] || 0) + 1;
  const item = {
    verb: cell(row, "verb"),
    entry: cell(row, "entry"),
    headword: cell(row, "headword"),
    form: cell(row, "form"),
    analysis: cell(row, "proposed_focus_aspect"),
    comment: cell(row, "comment"),
  };
  if (/^keep/i.test(decision)) kept.push(item);
  if (/^check/i.test(decision)) checked.push(item);
}

console.log("Decisions:", counts);
console.log("\nKEEP (" + kept.length + "):");
for (const item of kept) console.log(`  ${item.verb.padEnd(9)} ${item.form.padEnd(18)} ${item.analysis}`);

if (checked.length) {
  console.log("\nCHECK (" + checked.length + "):");
  for (const item of checked) console.log(`  ${item.verb.padEnd(9)} ${item.form.padEnd(18)} ${item.analysis} ${item.comment}`);
}

writeFileSync(
  new URL("../data/forms-confirmed.json", import.meta.url),
  JSON.stringify({ kept, checked }, null, 2) + "\n",
  "utf8"
);
console.log("\nWritten data/forms-confirmed.json");
