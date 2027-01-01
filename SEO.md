# SEO status & monitoring

Live: https://kapampangan.vercel.app (v288, verified 2026-12-29)

## Done & verified

| Step | Status | Evidence |
|---|---|---|
| 1. Prerender / SSR | Done | `scripts/prerender.mjs` runs after `vite build` in both `npm run build` and `npm run build:vercel`. It writes static HTML for the home page, 26 letter pages (`/letter/A`…`/letter/Z`), and all 10,894 `/word/<slug>` pages. `curl https://kapampangan.vercel.app/word/campul` raw HTML contains the headword `kampúl`, IPA `/kam.ˈpuːl/`, other spelling `campul`, part of speech, and the definition `Mikampul kampul, like Mikampil kampil.` The SPA script still hydrates. |
| 2. Per-page metadata | Done | Every page gets a unique `<title>` (with the entry word), unique meta description, self-referencing canonical, and page-specific OG tags (`og:title`, `og:description`, `og:url`, `og:type`) plus `twitter:card`. Verified two pages: `/word/campul` → title `kampúl — Capampángan–English Dictionary | Dicciunariu`, canonical `…/word/campul`, desc `kampúl — Mikampul kampul, like Mikampil kampil.`; `/word/kanlas` → title `kanlas — …`, canonical `…/word/kanlas`, desc `kanlas — to replace somebody in office`. **v288:** collision-safe titles/descriptions for duplicate displayed headwords — all **10,894 word pages** now have unique titles (0 duplicate groups) and unique descriptions (0 duplicate groups); non-primary duplicate pages get `(2)` / `(entry 2)` suffixes. |
| 3. sitemap.xml | Done | `https://kapampangan.vercel.app/sitemap.xml` returns valid XML, 1,668,823 bytes (1.59 MB, under 50 MB), 10,923 URLs (under 50,000), all unique absolute `https://kapampangan.vercel.app/...` URLs. Includes home, `/translate`, `/sintang-cayanacan`, 26 letter pages, 10,894 word pages. Generated at build time; also written to `public/sitemap.xml`. `robots.txt` points to it. |
| 4. JSON-LD | Done | Every word page has a `<script type="application/ld+json">` with `@type: DefinedTerm`, `name`, `description` (definition), `url`, `alternateName` (when present), and `inDefinedTermSet` (`DefinedTermSet` with site name/url). Sample `/word/campul`: Schema.org validator reports **0 errors, 0 warnings** for `DefinedTerm`. Google Rich Results Test crawls successfully; it shows "No rich results detected" because `DefinedTerm` is not a Google rich-result type (expected — Google still reads the structured data). |
| 5. Google Search Console | Verified + sitemap submitted | Property `https://kapampangan.vercel.app/` added and verified via `<meta name="google-site-verification" content="Q1GYb-gxgf3Afes-Mfd_XDDtyegdHlLfte6cxKR6be0" />` in the `index.html` `<head>` (copied into every prerendered page). Sitemap `sitemap.xml` submitted → **Status: Success**, 10,923 discovered pages. URL Inspection live test on `/word/campul`: "URL is available to Google", "Page can be indexed". |
| 6. Bing | Verified + sitemap submitted | Bing Webmaster Tools site `https://kapampangan.vercel.app/` added and verified via `<meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />` in `index.html` `<head>` (v287, copied into every prerendered page). Sitemap `https://kapampangan.vercel.app/sitemap.xml` → **Status: Success**, **10.9K URLs discovered**, 0 errors, 0 warnings. **URL Submission:** 99 priority URLs submitted (home, `/translate`, `/sintang-cayanacan`, all 26 letter pages, 70 word pages, `/word/campul`, `/word/kanlas`). **URL Inspection:** home → "Indexed successfully / URL can appear on Bing / No SEO/GEO issues found / 2 Markup types found (JSON-LD, OpenGraph)"; `/word/campul` → "Not discovered" (normal, submitted recently). **IndexNow:** all 10,923 URLs also accepted (HTTP 200) using key `fc824d5e741d241579109a1a1957f413`, key file `https://kapampangan.vercel.app/fc824d5e741d241579109a1a1957f413.txt`, script `scripts/indexnow-submit.mjs`. |
| 7. Vercel headers | Clean | `curl -I https://kapampangan.vercel.app` → HTTP/2 200, `content-type: text/html; charset=utf-8`, `server: Vercel`, `x-vercel-cache: HIT`, `strict-transport-security: …` — **no `x-robots-tag`**. Generated production deployment URLs (e.g. `dicciunariu-…-ukluban1.vercel.app`) do return `x-robots-tag: noindex` and 302 to SSO; that is normal and they are not the canonical domain. |

## Raw headers (2026-12-29)

```
HTTP/2 200
accept-ranges: bytes
access-control-allow-origin: *
age: 469
cache-control: public, max-age=0, must-revalidate
content-disposition: inline
content-type: text/html; charset=utf-8
date: Mon, 28 Dec 2026 23:20:49 GMT
etag: "22cf46379ccd77da84fbb1c639e03412"
last-modified: Mon, 28 Dec 2026 23:12:59 GMT
server: Vercel
strict-transport-security: max-age=63072000; includeSubDomains; preload
x-vercel-cache: HIT
x-vercel-id: sin1::7qd94-1798500049649-299633ea28d9
content-length: 7634
```

## Google Search Console — remaining owner items

- **Request Indexing**: on 2026-12-28 23:1x UTC the homepage request returned
  "Quota exceeded — daily quota, try again tomorrow". Automated retry ran
  2026-12-29 10:00 UTC (02:00 PST, logged in, `/word/campul` inspected OK =
  "Discovered – currently not indexed") but still returned **"Quota exceeded"**
  — quota had not rolled over even after midnight Pacific. Target URLs still
  pending: `/`, `/word/campul`, `/word/kanlas`, `/letter/K`, `/translate`,
  `/sintang-cayanacan`. Retry on 2026-12-30 (later Pacific morning) or do it
  manually:
  1. Open `https://search.google.com/search-console?resource_id=https%3A%2F%2Fkapampangan.vercel.app%2F`.
  2. Paste a URL in the top "Inspect any URL" box and press Enter.
  3. Click **REQUEST INDEXING** and wait for the live test to finish.
- Do **not** remove the `google-site-verification` meta tag from `index.html`.

## Bing Webmaster Tools — done (v287, 2026-12-29)

Site is added, verified, sitemap submitted, and priority URLs submitted in
the owner's logged-in Bing Webmaster Tools session.

- Verification meta tag (keep it in `index.html`, do not remove):
  `<meta name="msvalidate.01" content="CBC21189002F0D510B642C577351C4E7" />`
- Sitemaps → `https://kapampangan.vercel.app/sitemap.xml`: **Success**,
  **10.9K URLs discovered**, 0 errors, 0 warnings.
- URL Submission: **99 URLs submitted successfully** (daily quota 100).
  Next day, submit another 100 with:
  1. Open `https://www.bing.com/webmasters/submiturl?siteUrl=https://kapampangan.vercel.app/`.
  2. Click **Submit URLs**, paste up to 100 URLs (one per line), click **Submit**.
- URL Inspection: home is **Indexed successfully**; `/word/campul` was
  "Not discovered" right after submission — normal, check again in a few days.
- IndexNow already submitted all 10,923 URLs (accepted; the remaining
  921 via `--offset 10000` on 2026-12-30: ok=921 fail=0).
- Do not remove the `msvalidate.01` meta tag from `index.html`.

## 2027-01-01 Bing check (day 3)

- Live site healthy: `curl -I` sitemap.xml, robots.txt, home → HTTP/2 200, no
  `x-robots-tag`; robots.txt allows `/` except `/admin`, sitemap linked;
  `/word/campul` → 200.
- Bing Webmaster Tools URL Inspection could NOT be opened: the in-app browser
  session was not available (not open in Rune), and a temp copy of Chrome
  Profile 2 redirected `bing.com/webmasters/urlinspection` to
  `/webmasters/about` with "Sign In" — Microsoft session not present/expired.
  Home, `/word/campul`, `/word/kanlas`, and the Sitemaps page were not
  inspected this run. **Owner action:** sign in to Bing Webmaster Tools again
  (then re-check).
- Anonymous Bing `site:kapampangan.vercel.app` returned unrelated results
  (Bing showed date-filtered fallback, 0 links to kapampangan.vercel.app) and
  `"kapampangan.vercel.app"` showed 18,500 unrelated results — no indexed
  pages visible logged-out. 3 days after sitemap submission this is normal
  (crawl/ index lag); re-check in week 1–2 from a signed-in session.
- Quota/indexing blocker check: none found in robots/headers.

## Post-deployment monitoring checklist

Baseline on day 1 (2026-12-29): Google `site:kapampangan.vercel.app` returns
"did not match any documents" — normal, the sitemap was just submitted.
Bing: home page already shows **Indexed successfully** in URL Inspection;
sitemap reports **Success, 10.9K discovered**; 99 priority URLs submitted;
IndexNow accepted all 10,923 URLs.

- **Week 1**: In Search Console → Indexing → Pages, confirm the sitemap status
  is Success and pages start moving from "Discovered – currently not indexed".
  A newly verified property can show "Processing data, please check again in a
  day or so" at first. Do not panic at "Discovered – currently not indexed" —
  this is normal for a new site with 10k pages.
- **Weeks 2–4**: Run `site:kapampangan.vercel.app` on Google and Bing. Check the
  Page Indexing report for:
  - "Crawled – currently not indexed" / "Duplicate without user-selected
    canonical": check canonical URLs and improve thin descriptions (definitions
    are source text; do not fabricate content).
  - "Discovered – currently not indexed" for many pages: wait, keep internal
    links (letter pages + breadcrumbs) and request indexing for top pages.
  - "Blocked by robots.txt" or "Excluded by noindex": check `robots.txt` and
    headers; `/admin` is intentionally blocked.
  - Sitemap errors: open the sitemap row in GSC to see the exact fetch error.
- **Weeks 4–8**: Expect priority pages (home, `/translate`, `/letter/K`, common
  words) to index first; the full 10,894-page dictionary can take weeks or
  months. Continue requesting indexing for a few key pages per day. Do not
  expect all pages simultaneously.
- **After every future deploy**: `build:vercel` re-runs prerender, so new/edited
  headwords and sitemap regenerate automatically. Keep both verification
  `<meta>` tags (`google-site-verification` and `msvalidate.01`) in
  `index.html`. Bump `sw.js` VERSION, then
  submit new/changed URLs with:
  `node scripts/indexnow-submit.mjs fc824d5e741d241579109a1a1957f413`
  (IndexNow will pick up the whole current sitemap; use `--limit` / `--offset`
  for the 10,000/day quota).
