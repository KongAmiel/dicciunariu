#!/usr/bin/env node
/**
 * Add a Samson PDF page link to every row of the "PDF missing review" tab.
 *
 * Usage: node scripts/sheet-pdf-links.mjs <spreadsheetId>
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const TAB = "PDF missing review";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const PDF = "https://kapampangan.vercel.app/bergano/Kapampangan_Dictionary.pdf";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-pdf-links.mjs <spreadsheetId>");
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

const items = JSON.parse(readFileSync(new URL("../data/pdf-missing-review.json", import.meta.url), "utf8"));
const values = [["samson_pdf"]];
for (const item of items) {
  const page = Number(item.page) || 0;
  values.push([`=HYPERLINK("${PDF}#page=${page}","p.${page}")`]);
}

const putRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!H1")}?valueInputOption=USER_ENTERED`,
  { method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ values }) }
);
const put = await putRes.json();
if (!putRes.ok) {
  console.error("Write failed: " + (put.error?.message || putRes.status));
  process.exit(1);
}
console.log(`Wrote ${values.length - 1} PDF page links (${put.updatedCells} cells).`);
console.log(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
