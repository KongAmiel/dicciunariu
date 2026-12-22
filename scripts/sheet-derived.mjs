#!/usr/bin/env node
/**
 * Write the morphology-derived forms to a "Derived review" tab.
 *
 * Usage: node scripts/sheet-derived.mjs <spreadsheetId>
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const TAB = process.env.SHEET_TAB || "Derived review";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-derived.mjs <spreadsheetId>");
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
const auth = { Authorization: "Bearer " + token };

const items = JSON.parse(readFileSync(new URL("../data/forms-derived.json", import.meta.url), "utf8"));

const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`, { headers: auth });
const meta = await metaRes.json();
if (!metaRes.ok) {
  console.error("Cannot open the sheet: " + (meta.error?.message || metaRes.status));
  process.exit(1);
}
const exists = (meta.sheets || []).some((s) => s.properties.title === TAB);

if (!exists) {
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

const existing = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!A1:A3")}`,
  { headers: auth }
)
  .then((r) => (r.ok ? r.json() : {}))
  .catch(() => ({}));
if ((existing.values || []).some((row) => row.some((v) => String(v).trim()))) {
  console.error("The tab already has content; aborting so nothing is overwritten: " + TAB);
  process.exit(1);
}

const header = ["verb", "entry", "headword", "form", "derived_focus", "derived_aspect", "reasons", "decision", "comment"];
const values = [header];
for (const item of items) {
  const d = item.derivedAnalysis || {};
  values.push([
    item.verb,
    item.entry,
    item.headword,
    item.form,
    d.focus || "",
    d.aspect || "",
    (d.reasons || []).join("; "),
    "",
    "",
  ]);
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
console.log(`Wrote ${values.length - 1} rows (${put.updatedCells} cells).`);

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
          range: { startRowIndex: 1, startColumnIndex: 7, endColumnIndex: 8 },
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
  })
});
if (!format.ok) console.warn("Formatting skipped: " + (await format.text()).slice(0, 160));
else console.log("Formatting applied.");

console.log(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
