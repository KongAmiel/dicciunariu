#!/usr/bin/env node
/**
 * Write data/forms-review.csv into a Google Sheet with a service account.
 *
 * Usage:
 *   node scripts/sheet-write.mjs <spreadsheetId> [csvPath]
 *
 * The service account key is read from
 *   ~/.config/dicciunariu/google-service-account.json
 * (override with GOOGLE_SERVICE_ACCOUNT).
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const CSV_PATH = process.argv[3] || "data/forms-review.csv";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-write.mjs <spreadsheetId> [csvPath]");
  process.exit(1);
}

const key = JSON.parse(readFileSync(KEY_PATH, "utf8"));
const b64url = (value) => Buffer.from(value).toString("base64url");

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: key.client_email,
      scope: SCOPE,
      aud: key.token_uri,
      iat: now,
      exp: now + 3600,
    })
  );
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(header + "." + claim)
    .sign(key.private_key);
  const jwt = header + "." + claim + "." + signature.toString("base64url");

  const res = await fetch(key.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error("Token request failed: " + (body.error_description || body.error || res.status));
  return body.access_token;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const token = await accessToken();
const auth = { Authorization: "Bearer " + token };

const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`, { headers: auth });
const meta = await metaRes.json();
if (!metaRes.ok) {
  console.error("Cannot open the sheet: " + (meta.error?.message || metaRes.status));
  console.error("Share the sheet with " + key.client_email + " as Editor.");
  process.exit(1);
}

const title = meta.sheets[0].properties.title;
const values = parseCsv(readFileSync(CSV_PATH, "utf8"));
const range = encodeURIComponent(`'${title}'!A1`);

const putRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${range}?valueInputOption=USER_ENTERED`,
  { method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ values }) }
);
const put = await putRes.json();
if (!putRes.ok) {
  console.error("Write failed: " + (put.error?.message || putRes.status));
  process.exit(1);
}
console.log(`Wrote ${values.length - 1} rows to "${title}" (${put.updatedCells} cells).`);

const formatRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}:batchUpdate`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({
    requests: [
      {
        updateSheetProperties: {
          properties: { gridProperties: { frozenRowCount: 1 } },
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
  }),
});
if (!formatRes.ok) console.warn("Formatting skipped: " + (await formatRes.text()).slice(0, 160));
else console.log("Formatting applied: frozen header, bold header, decision dropdown.");

console.log(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
