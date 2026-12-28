# Google Search Console checklist — kapampangan.vercel.app

Status: the verification meta tag is **already in the codebase and live**
(added in v286; property verified, sitemap submitted per `SEO.md`). Use the
steps below for a fresh setup, re-verification, or an operator run-through.
Do **not** remove the tag once verified.

## 0. Prerequisites (operator)

- A Google account that should own the Search Console property.
- Write access to this repo and to the Vercel project for
  `kapampangan.vercel.app`.
- Run commands from the repo root.

## 1. Add the URL-prefix property

1. Open <https://search.google.com/search-console> and sign in.
2. Top-left property selector → **Add property**.
3. Choose **URL prefix** (left column, not **Domain**).
4. Enter exactly: `https://kapampangan.vercel.app/` (include `https://` and
   the trailing `/`).
5. Click **Continue**. The verification screen opens.

## 2. HTML-tag verification — exact head placement

1. On the verification screen, expand **HTML tag**.
2. The tag must be in `index.html` inside `<head>`, before `</head>`.
   The current verified tag is:

   ```html
   <meta name="google-site-verification" content="Q1GYb-gxgf3Afes-Mfd_XDDtyegdHlLfte6cxKR6be0" />
   ```

3. Open `index.html` and confirm it sits between `<head>` and `</head>`
   (currently line 9, right after the description meta):

   ```html
   <head>
     <meta charset="utf-8" />
     <meta name="referrer" content="no-referrer" />
     <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
     <title>Dicciunariu — Capampángan Dictionary</title>
     <meta name="description" content="..." />
     <meta name="google-site-verification" content="Q1GYb-gxgf3Afes-Mfd_XDDtyegdHlLfte6cxKR6be0" />
     <meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />
     ...
   </head>
   ```

   - If Google shows a **different** token in the operator's own GSC session,
     replace the `content` value with that exact token; keep the attribute
     order and self-closing `/>`. Do not add a second tag.
   - Keep the `msvalidate.01` (Bing) tag — do not remove it.
   - `scripts/prerender.mjs` copies the homepage `<head>` into every
     prerendered page, so this single tag covers `/` and all `/word/...` and
     `/letter/...` pages. Do not edit generated `dist*/` files by hand.

4. Optional local check before deploying:

   ```bash
   grep -n 'google-site-verification' index.html
   ```

   It must print exactly one line with the tag.

## 3. Redeploy

1. Bump the service-worker version in `public/sw.js` (`VERSION`, currently
   `'v287'` → next version) so returning users pick up the new HTML.
2. Build the Vercel output:

   ```bash
   npm run build:vercel
   ```

   This runs `make-runtime-data`, `vite build` into `dist-vercel`, then
   `scripts/prerender.mjs dist-vercel` (which copies the `<head>` including
   the verification tag into `dist-vercel/index.html` and every prerendered
   page, and regenerates `sitemap.xml`).

3. Confirm the tag was copied into the build:

   ```bash
   grep -n 'google-site-verification' dist-vercel/index.html dist-vercel/word/campul.html
   ```

4. Deploy from `dist-vercel`:

   ```bash
   cp ../dicciunariu/.vercel/project.json dist-vercel/.vercel/project.json
   cd dist-vercel
   npx vercel@latest deploy --prod --yes
   ```

5. Confirm the live homepage has the tag before clicking Verify:

   ```bash
   curl -s https://kapampangan.vercel.app/ | grep -o '<meta name="google-site-verification"[^>]*>'
   curl -s -o /dev/null -w '%{http_code}\n' https://kapampangan.vercel.app/sitemap.xml
   ```

   Expected: the exact `<meta ...>` line and `200`. If the old tag/HTML is
   still served, wait for the Vercel deployment to finish or purge cache and
   re-check; verification fails until the live page contains the tag.

6. Back in GSC, click **Verify**. Expected: "Ownership verified".

## 4. Submit `sitemap.xml`

1. In the verified property, left sidebar → **Sitemaps**.
2. Under **Add a new sitemap**, in the **Enter sitemap URL** field, type
   exactly:

   ```text
   sitemap.xml
   ```

   (GSC resolves it to `https://kapampangan.vercel.app/sitemap.xml`; you may
   paste the full URL instead).
3. Click **Submit**.
4. Refresh the page after a minute. Expected: row for `sitemap.xml` with
   **Status: Success** and ~10,923 discovered URLs (currently 10,923; grows as
   dictionary entries are added). Check errors/warnings = 0.

## 5. Request indexing with URL Inspection

URL-level **Request Indexing** has a small daily quota, so if GSC returns
"Quota exceeded — daily quota, try again tomorrow", stop and retry after
midnight Pacific time on the next day. Do not spam the button.

For each URL below, repeat:

1. In GSC click the **URL Inspection** search box at the top
   ("Inspect any URL in https://kapampangan.vercel.app/").
2. Paste the full URL and press **Enter**.
3. Wait for the live test to finish.
4. Click **REQUEST INDEXING** and wait for the confirmation.

Request indexing for the homepage and these representative entry pages
(all currently return HTTP 200):

1. `https://kapampangan.vercel.app/` — homepage
2. `https://kapampangan.vercel.app/word/campul` — sample entry (campul)
3. `https://kapampangan.vercel.app/word/kanlas` — sample entry (kanlas)
4. `https://kapampangan.vercel.app/word/ampil` — sample entry (ampil)
5. `https://kapampangan.vercel.app/word/achata` — sample entry (achata)

Optionally also inspect a letter hub such as
`https://kapampangan.vercel.app/letter/K`.

Expected on a healthy URL: "URL is available to Google", "Page can be
indexed", and the page-specific `<title>`/canonical shown.

## 6. After submission

- Day 1: sitemap status **Success**; homepage usually inspected/indexed
  first. New properties may show "Processing data, please check again in a
  day or so".
- Week 1: **Indexing → Pages** should move pages from "Discovered – currently
  not indexed" as crawling progresses. This is slow/normal for ~10,900 pages.
- Run `site:kapampangan.vercel.app` on Google after a few days.
- Keep the `google-site-verification` meta tag in `index.html` forever.
- See `SEO.md` for monitoring and the Bing checklist for Bing Webmaster Tools.
