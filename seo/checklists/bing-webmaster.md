# Bing Webmaster Tools checklist — kapampangan.vercel.app

Status: the verification meta tag is **already in the codebase and live**
(added in v287, 2026-12-29). The site is verified, `sitemap.xml` is submitted
with **Success**, and an initial batch of priority URLs was submitted.
Use the steps below for a fresh setup, re-verification, or an operator
run-through. Do **not** remove the verification tag once verified.

## 0. Prerequisites (operator)

- A Microsoft account that should own the Bing Webmaster Tools site.
- For the Google Search Console import option: a Google account with access
  to the verified Search Console property `https://kapampangan.vercel.app/`.
- Write access to this repo and to the Vercel project for
  `kapampangan.vercel.app`.
- Run commands from the repo root.
- Manual URL submission quota: **100 URLs per day** for this site. Do not
  exceed it; unused quota does not roll over.

## 1. Add the site and verify ownership

Open <https://www.bing.com/webmasters> and sign in. Choose **one** of the two
paths below.

### Option A — Import from Google Search Console (fastest)

1. On the Bing Webmaster Tools home/dashboard, click
   **Import from Google Search Console** (or **Add site** → import option).
2. Sign in to the Google account that owns the verified Search Console
   property and grant Bing read access.
3. Select the property `https://kapampangan.vercel.app/` and confirm the
   import.
4. Wait for Bing to list `https://kapampangan.vercel.app/` as a verified site.
5. Continue to **Section 2** and confirm that `sitemap.xml` appears; if Bing
   did not import it, submit it manually as described there.

### Option B — Add manually and verify with the HTML meta tag

The required tag is **already in `index.html` inside `<head>`** (currently
line 10) and is copied by `scripts/prerender.mjs` into every prerendered page:

```html
<meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />
```

1. In Bing Webmaster Tools, click **Add site**.
2. Enter the site URL exactly:

   ```text
   https://kapampangan.vercel.app/
   ```

3. Choose **Add** to start verification.
4. Expand **HTML meta tag** verification. Confirm the tag matches the one
   above.
   - If Bing shows a **different** token in the operator's own session,
     replace the `content` value in `index.html` with that exact token; keep
     the attribute order and self-closing `/>`. Do not add a second
     `msvalidate.01` tag.
   - Keep the Google Search Console tag
     (`google-site-verification`) in the same `<head>` — do not remove it.
   - `scripts/prerender.mjs` copies the homepage `<head>` into every
     prerendered page, so this single tag covers `/`, `/letter/...` and all
     `/word/...` pages. Never edit generated `dist*/` files by hand.
5. Optional local check before deploying:

   ```bash
   grep -n 'msvalidate.01' index.html
   ```

   It must print exactly one line with the tag.

6. If and only if the tag was changed or added, redeploy (see Section 3),
   then return to Bing Webmaster Tools and click **Verify**.
   Expected: ownership verified. If the site was already verified with the
   current tag, no redeploy is needed.

### Option C — XML file verification (alternative)

Only needed if the HTML meta tag route is unavailable or the operator
prefers XML. Bing Webmaster Tools generates the exact file contents; **do not
invent the token**.

1. On the verification screen, choose **XML file** and download the
   `BingSiteAuth.xml` file Bing provides.
2. Save it as `public/BingSiteAuth.xml` (Vite copies `public/` to the site
   root on build). The file format is:

   ```xml
   <?xml version="1.0"?>
   <users>
     <user>TOKEN_FROM_BING_WEBMASTER_TOOLS</user>
   </users>
   ```

3. Redeploy (Section 3).
4. Confirm the live file returns HTTP 200 and the exact Bing-provided XML:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://kapampangan.vercel.app/BingSiteAuth.xml
   curl -s https://kapampangan.vercel.app/BingSiteAuth.xml
   ```

5. Click **Verify** in Bing Webmaster Tools.

> Current repo status: the meta tag path is active
> (`index.html` + live homepage). There is no `BingSiteAuth.xml`; none is
> required while the meta tag is present.

## 2. Submit `sitemap.xml`

1. In the verified site's left sidebar, open **Sitemaps**.
2. Click **Submit sitemap**.
3. Enter exactly:

   ```text
   https://kapampangan.vercel.app/sitemap.xml
   ```

4. Click **Submit**.
5. Refresh after a minute. Expected row:
   - **Status:** Success
   - **URLs discovered:** ~10.9K (currently 10,923; grows as entries are added)
   - **Errors / warnings:** 0 / 0

`robots.txt` already points to the sitemap (`Sitemap:
https://kapampangan.vercel.app/sitemap.xml`), and the file is regenerated at
build time by `scripts/prerender.mjs`.

Local sanity check:

```bash
grep -c '<loc>' dist-vercel/sitemap.xml
curl -s -o /dev/null -w '%{http_code}\n' https://kapampangan.vercel.app/sitemap.xml
```

Expected: `10923` (or the current entry count) and `200`.

## 3. Redeploy (only if a verification tag or file changed)

If no repo file changed, skip this section and click **Verify** in Bing.

1. Bump the service-worker version in `public/sw.js` (`VERSION`, currently
   `'v287'` → next version) so returning users pick up the new HTML.
2. Build the Vercel output:

   ```bash
   npm run build:vercel
   ```

   This runs `make-runtime-data`, `vite build` into `dist-vercel`, then
   `scripts/prerender.mjs dist-vercel` (which copies `<head>` including the
   verification tag into `dist-vercel/index.html` and every prerendered page,
   and regenerates `sitemap.xml`).

3. Confirm the verification artifact is in the build:

   ```bash
   grep -n 'msvalidate.01' dist-vercel/index.html
   grep -n 'msvalidate.01' dist-vercel/word/campul.html
   # Only if using Option C:
   test -f dist-vercel/BingSiteAuth.xml && echo OK
   ```

4. Deploy from `dist-vercel`:

   ```bash
   cp ../dicciunariu/.vercel/project.json dist-vercel/.vercel/project.json
   cd dist-vercel
   npx vercel@latest deploy --prod --yes
   ```

5. Confirm the live homepage has the tag before clicking Verify:

   ```bash
   curl -s https://kapampangan.vercel.app/ | grep -o '<meta name="msvalidate.01"[^>]*>'
   ```

   Expected:

   ```html
   <meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />
   ```

   If old HTML is still served, wait for the Vercel deployment to finish or
   purge cache and re-check; verification fails until the live page contains
   the tag.

## 4. Manually submit key pages (100 URLs/day maximum)

Bing's URL Submission tool accepts up to **100 URLs per day** per site.
Paste absolute URLs, one per line.

1. Open the URL Submission page directly:

   <https://www.bing.com/webmasters/submiturl?siteUrl=https://kapampangan.vercel.app/>

   (or left sidebar → **URL Submission**).
2. Click **Submit URLs**.
3. Paste up to 100 URLs, one per line, and click **Submit**.
4. Wait for the confirmation that the URLs were submitted successfully.
5. If Bing reports the daily quota is exhausted, stop and resume the next
   day. Do not exceed 100 in a calendar day.

### Generate a prioritized 100-URL batch

The priority order is: homepage, `/translate`, `/sintang-cayanacan`, the 26
letter pages, then dictionary word pages in sitemap order. From the repo
root, generate day 1 (`slice(0, 100)`):

```bash
node --input-type=module -e '
import fs from "node:fs";
const xml = fs.readFileSync("dist-vercel/sitemap.xml", "utf8");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const prio = (u) =>
  u === "https://kapampangan.vercel.app/" ? 0
  : /^https:\/\/kapampangan\.vercel\.app\/(translate|sintang-cayanacan)$/.test(u) ? 1
  : u.includes("/letter/") ? 2 : 3;
const ordered = urls
  .map((u, i) => ({ u, i }))
  .sort((a, b) => prio(a.u) - prio(b.u) || a.i - b.i)
  .map((x) => x.u);
console.log(ordered.slice(0, 100).join("\n"));
' > /tmp/opencode/bing-urls-day1.txt
wc -l /tmp/opencode/bing-urls-day1.txt
```

Paste the contents of `/tmp/opencode/bing-urls-day1.txt` into the URL
Submission box.

For subsequent days, change `slice(0, 100)` to `slice(100, 200)`,
`slice(200, 300)`, etc. (or regenerate from the current sitemap). The first
29 URLs are the key non-word pages if you want to submit a shorter list:

1. `https://kapampangan.vercel.app/` — homepage
2. `https://kapampangan.vercel.app/translate` — translator
3. `https://kapampangan.vercel.app/sintang-cayanacan` — poem page
4. The 26 letter hubs: `https://kapampangan.vercel.app/letter/A` through
   `https://kapampangan.vercel.app/letter/Z`

Representative entry pages to include in any manual batch:
`https://kapampangan.vercel.app/word/campul`,
`https://kapampangan.vercel.app/word/kanlas`,
`https://kapampangan.vercel.app/word/ampil`,
`https://kapampangan.vercel.app/word/achata`.

> Existing status: the 2026-12-29 run already submitted 99 priority URLs
> (home, `/translate`, `/sintang-cayanacan`, all 26 letter pages, 70 word
> pages including `/word/campul` and `/word/kanlas`). For the next batch,
> check Bing's URL Submission history first and submit the next unused batch
> (start at `slice(100, 200)` unless history shows otherwise).

### Optional: verify with URL Inspection

1. In Bing Webmaster Tools, open **URL Inspection**.
2. Enter `https://kapampangan.vercel.app/` and run the inspection.
   Expected for a healthy homepage: "Indexed successfully" (or "URL can
   appear on Bing"), no SEO/GEO issues, structured data detected.
3. Repeat for `https://kapampangan.vercel.app/word/campul`. A newly submitted
   entry can show "Not discovered" for a few days — that is normal.

## 5. Optional: IndexNow for all URLs

The site already has an IndexNow key and key file:

- Key: `fc824d5e741d241579109a1a1957f413`
- Key file: `https://kapampangan.vercel.app/fc824d5e741d241579109a1a1957f413.txt`
- Script: `scripts/indexnow-submit.mjs`

IndexNow is separate from the 100/day manual URL Submission quota. On
2026-12-29 all 10,923 sitemap URLs were accepted (HTTP 200). After future
deploys that add/change URLs, run:

```bash
node scripts/indexnow-submit.mjs fc824d5e741d241579109a1a1957f413
```

Use `--limit` / `--offset` if you need to split the 10,000-per-day IndexNow
batch limit.

## 6. After submission / monitoring

- Day 1: Sitemaps row shows **Success**; URL Submission shows the submitted
  count. New sites may take hours/days to show indexed pages.
- Week 1: run `site:kapampangan.vercel.app` on Bing and inspect
  **Indexing → Pages** / URL Inspection for the homepage and top letter hubs.
  "Discovered – currently not indexed" is normal for a ~10,900-page site.
- Keep the `msvalidate.01` meta tag (and the Google tag) in `index.html`
  permanently.
- Do not remove `public/fc824d5e741d241579109a1a1957f413.txt`.
- Full current status and evidence are in `SEO.md` (Bing row and the
  "Bing Webmaster Tools — done" section).
