# Google Search Console checklist

- [ ] Sign in to https://search.google.com/search-console
- [ ] Add property → URL prefix → `https://kapampangan.vercel.app/`
- [ ] Choose HTML tag verification
- [ ] Copy the `<meta name="google-site-verification" ...>` tag
- [ ] Paste into homepage `<head>` (or the shared head template)
- [ ] Redeploy to Vercel
- [ ] Return to GSC and click Verify
- [ ] Go to Sitemaps → submit `sitemap.xml`
- [ ] Open URL Inspection → enter homepage → Request Indexing
- [ ] Repeat Request Indexing for 3–5 representative entry pages
- [ ] After 7 days, check "Page Indexing" report
