#!/usr/bin/env node
/**
 * Export the translator test page to a Google Sheet tab for review.
 *
 * Usage: node scripts/sheet-tests.mjs <spreadsheetId>
 *
 * Writes a "Translator tests" tab with one row per check: input, expected,
 * engine output, PASS/FAIL, and a decision dropdown. Re-running is refused when
 * the tab already has content, so review notes are never overwritten.
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { TEST_CASES, REVERSE_CASES } from "../src/translator/tests.js";
import { translateToKapampangan, translateToEnglish } from "../src/translator/engine.js";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const TAB = "Translator tests";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-tests.mjs <spreadsheetId>");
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

const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`, { headers: auth });
const meta = await metaRes.json();
if (!metaRes.ok) {
  console.error("Cannot open the sheet: " + (meta.error?.message || metaRes.status));
  process.exit(1);
}
let tab = (meta.sheets || []).find((s) => s.properties.title === TAB);

if (tab) {
  const existing = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!A1:A3")}`,
    { headers: auth }
  ).then((r) => (r.ok ? r.json() : {}));
  if ((existing.values || []).some((row) => row.some((v) => String(v).trim()))) {
    console.error(`The tab "${TAB}" already has content. Rename or clear it first so nothing is overwritten.`);
    process.exit(1);
  }
} else {
  const add = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}:batchUpdate`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: TAB } } }] }),
  });
  if (!add.ok) {
    console.error("Could not create the tab: " + (await add.text()).slice(0, 200));
    process.exit(1);
  }
  console.log("Created tab:", TAB);
}

const values = [
  ["#", "direction", "input", "expected", "engine", "check", "why", "options", "decision", "comment"],
];

let n = 0;
for (const t of TEST_CASES) {
  n += 1;
  const r = translateToKapampangan(t.en, t.options);
  const got = r.ok ? r.sentence : "ERROR: " + r.message;
  const pass = r.ok && t.must.every((m) => r.sentence.includes(m));
  values.push([n, "EN → KP", t.en, t.kp, got, pass ? "PASS" : "FAIL", (t.why || []).join(", "), t.options ? JSON.stringify(t.options) : "", "", ""]);
}
for (const t of REVERSE_CASES) {
  n += 1;
  const r = translateToEnglish(t.kp);
  const got = r.ok ? r.sentence : "ERROR: " + r.message;
  const pass = r.ok && got === t.en;
  values.push([n, "KP → EN", t.kp, t.en, got, pass ? "PASS" : "FAIL", "", "", "", ""]);
}

const putRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!A1")}?valueInputOption=USER_ENTERED`,
  { method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ values }) }
);
const put = await putRes.json();
if (!putRes.ok) {
  console.error("Write failed: " + (put.error?.message || putRes.status));
  process.exit(1);
}
console.log(`Wrote ${values.length - 1} test rows to ${TAB}.`);

const format = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}:batchUpdate`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({
    requests: [
      {
        updateSheetProperties: {
          properties: { title: TAB, gridProperties: { frozenRowCount: 1 } },
          fields: "gridProperties.frozenRowCount",
        },
      },
      {
        repeatCell: {
          range: { startRowIndex: 0, endRowIndex: 1 },
          cell: { userEnteredFormat: { textFormat: { bold: true } } },
          fields: "userEnteredFormat.textFormat.bold",
        },
      },
      {
        setDataValidation: {
          range: { startRowIndex: 1, startColumnIndex: 8, endColumnIndex: 9 },
          rule: {
            condition: {
              type: "ONE_OF_LIST",
              values: [
                { userEnteredValue: "Keep" },
                { userEnteredValue: "Reject" },
                { userEnteredValue: "Check" },
              ],
            },
            showCustomUi: true,
          },
        },
      },
    ],
  }),
});
if (!format.ok) console.warn("Formatting skipped: " + (await format.text()).slice(0, 160));
else console.log("Formatting applied.");

console.log(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
