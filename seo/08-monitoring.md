# Post-deployment SEO monitoring — kapampangan.vercel.app

Baseline: live at v288, sitemap submitted to Google Search Console and Bing
Webmaster Tools on 2026-12-29 (`sitemap.xml`, 10,923 URLs). **Allow at least one
week after submission for indexing results — possibly several weeks for a
new site with ~10,900 pages.** Day-1 `site:kapampangan.vercel.app` on Google
showing no results is normal.

## Checklist

- [ ] **Day 1–2 — confirm receipts.** GSC → Sitemaps: `sitemap.xml` Status
      **Success**, ~10,923 discovered, 0 errors. Bing → Sitemaps: **Success**,
      10.9K URLs, 0 errors. GSC may say "Processing data, please check again in
      a day or so" — wait; do not resubmit repeatedly.
- [ ] **Week 1 — first indexing check (do not check earlier as a verdict).**
      - Search **Google**: `site:kapampangan.vercel.app`.
      - Search **Bing**: `site:kapampangan.vercel.app`.
      - GSC → **Indexing → Pages** ("Page Indexing" report): record the count
        for *Indexed* and each *Not indexed* reason.
      - Bing → URL Inspection for `/` and a few hubs (`/translate`,
        `/letter/K`, `/word/campul`).
- [ ] **Weeks 2–4 — compare trend.** Re-run both `site:` searches and the GSC
      Page Indexing report. Expect priority pages (home, `/translate`, letter
      hubs, common words) first; the 10,894 word pages will lag.
- [ ] **Weeks 4–8+ — full coverage.** Continue the same checks. Most of the
      dictionary may still be pending; indexing all 10k pages can take weeks to
      months. Keep requesting a few priority URLs per day (GSC quota resets
      after midnight Pacific; Bing manual quota is 100/day).
- [ ] **After every deploy** — confirm build log shows
      `prerendered home + 26 letter pages + ... word pages`, then run
      `node scripts/indexnow-submit.mjs fc824d5e741d241579109a1a1957f413`
      for new/changed URLs.

## If pages remain unindexed after ~1 week

In GSC **Indexing → Pages**, act by the listed reason:

| GSC status | What to do |
|---|---|
| **Discovered – currently not indexed** | Normal at this scale. Wait; strengthen internal links from letter hubs/breadcrumbs; request indexing for key pages only (small daily quota). |
| **Crawled – currently not indexed** | Check the page's raw HTML has unique title, description, canonical and real definition text; avoid thin/duplicate content. Do not invent definitions. |
| **Duplicate without user-selected canonical** | Inspect the reported URL; confirm its self-referencing `<link rel="canonical">` matches the sitemap URL. Check the title/description collision handling in `scripts/prerender.mjs`. |
| **Blocked by robots.txt / Excluded by noindex** | Check `public/robots.txt` (`/admin` is intentionally disallowed) and response headers for `x-robots-tag`. The production domain must not return `noindex`. |
| **Sitemap could not be read / errors** | Open the sitemap row in GSC for the exact fetch error; verify `curl -I https://kapampangan.vercel.app/sitemap.xml` returns 200 and valid XML. |
| **Server error (5xx) / Soft 404** | Fetch the URL directly; confirm the prerendered `.html` exists in `dist-vercel/` and returns 200. |

Also, for a specific page: run GSC **URL Inspection → Test live URL**. Healthy
result is "URL is available to Google" and "Page can be indexed". If a page is
still missing, request indexing for it (one-off, subject to quota), then verify
Bing indexing separately (Bing may lag Google). If several pages regress after
a deploy, check Vercel headers (`x-robots-tag`) and rebuild/redeploy rather
than editing `dist-vercel/` by hand.

## Analytics / logging — where to observe

- **No in-app analytics or logging exists.** The About page states "There is no
  server and no analytics"; searches, saved words and history stay in browser
  `localStorage` only. There is no gtag/GA, Vercel Analytics, or server-side
  logging code in the repo (`worker.js` is a static-asset pass-through). Do not
  treat localStorage as indexing telemetry.
- **Actual indexing data lives in the search consoles**, not the app: Google
  Search Console (**Indexing → Pages**, Sitemaps, URL Inspection, Performance)
  and Bing Webmaster Tools (**Sitemaps**, URL Submission, URL Inspection,
  IndexNow).
- **Hosting/log observation:** Vercel project dashboard → Deployments → Build
  Logs shows prerender counts and sitemap URL count from
  `scripts/prerender.mjs`; Vercel → Logs/Observability (if enabled on the
  project) can show requests from Googlebot/Bingbot to `dist-vercel` assets.
  These are platform-level, not codebase analytics.
- **Local submission logs:** `scripts/indexnow-submit.mjs` prints batch HTTP
  statuses and `done: ok=... fail=...`; run it with `--dry` to preview URLs.
- **Supabase** is used only for owner/admin content edits (words, images,
  posts, corrections), not for visitor or crawler logging.
