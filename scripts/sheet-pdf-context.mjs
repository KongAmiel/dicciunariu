#!/usr/bin/env node
/**
 * Add a context column from the Samson PDF page text to the review tab.
 *
 * Usage: node scripts/sheet-pdf-context.mjs <spreadsheetId>
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KEY_PATH =
  process.env.GOOGLE_SERVICE_ACCOUNT ||
  join(homedir(), ".config", "dicciunariu", "google-service-account.json");
const SHEET_ID = process.argv[2];
const LAYOUT = process.env.SAMSON_LAYOUT || "/tmp/opencode/samson-layout.txt";
const TAB = "PDF missing review";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

if (!SHEET_ID) {
  console.error("Usage: node scripts/sheet-pdf-context.mjs <spreadsheetId>");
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
const pages = readFileSync(LAYOUT, "utf8").split("\f");
const strip = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const values = [["pdf_context"]];
for (const item of items) {
  const page = pages[Number(item.page) - 1] || "";
  const hay = strip(page);
  const words = strip(item.candidate).split(" ").filter(Boolean);
  let at = -1;
  for (const size of [words[0]?.length || 0, 6, 5, 4]) {
    const needle = (words[0] || "").slice(0, size);
    if (needle.length < 4) continue;
    at = hay.indexOf(needle);
    if (at !== -1) break;
  }
  const context =
    at === -1
      ? ""
      : page
          .slice(Math.max(0, at - 180), at + 280)
          .replace(/\s+/g, " ")
          .trim();
  values.push([context]);
}

const putRes = await fetch(
  `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent("'" + TAB + "'!I1")}?valueInputOption=RAW`,
  { method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ values }) }
);
const put = await putRes.json();
if (!putRes.ok) {
  console.error("Write failed: " + (put.error?.message || putRes.status));
  process.exit(1);
}
const withContext = values.slice(1).filter((row) => row[0]).length;
console.log(`Wrote ${values.length - 1} rows, ${withContext} with context (${put.updatedCells} cells).`);
