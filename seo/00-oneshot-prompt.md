You are working on the codebase for kapampangan.vercel.app — a Kapampangan–English
dictionary and translator built as a client-side rendered SPA (Vite/React),
deployed on Vercel.

Goal: make dictionary entry pages discoverable and indexable by Google, Bing,
and AI crawlers.

Do these in order, and after each step report what you changed and how you
verified it:

1. PRERENDER/SSR: Make entry word, definition, and metadata appear in the
   initial HTML response (not only after JS runs). Use build-time static HTML
   generation per route or a Vite prerender/SSR plugin. Verify by curling a
   production entry URL and confirming the word and definition are in the raw
   HTML.

2. PER-PAGE METADATA: For each entry page generate a unique <title> (including
   the entry word), unique meta description, self-pointing canonical URL, and
   page-specific Open Graph tags. Verify two different entry pages produce
   different titles/descriptions/canonicals in raw HTML.

3. SITEMAP: Generate sitemap.xml at build time (or as a static file) listing
   homepage, translation page, and all entry pages. Use absolute URLs only.
   Max 50,000 URLs / 50MB. Verify it returns valid XML.

4. JSON-LD: Add DefinedTerm (or Article) structured data per entry page with
   term name, definition, URL. Verify with Google Rich Results Test.

5. GOOGLE SEARCH CONSOLE: Add URL-prefix property, HTML-tag verification meta
   in homepage <head>, submit sitemap, request indexing for homepage + 3–5
   entry pages. If you cannot access the console, output exact meta tag
   placement and a human checklist.

6. BING WEBMASTER TOOLS: Import from GSC or verify separately, submit sitemap,
   manually submit key pages (100/day limit). Same fallback: output a human
   checklist.

7. CHECK VERCEL HEADERS: Run `curl -I https://kapampangan.vercel.app` and
   confirm there is no `x-robots-tag: noindex` on the production domain.
   Report full headers.

8. MONITORING: Document that indexing takes at least one week; include
   `site:kapampangan.vercel.app` checks and Search Console "Page Indexing"
   review.

Constraints: do not fabricate Kapampangan words/definitions; do not add login
walls, API keys, or paid services; keep all existing lookup/translation
working; prefer build-time solutions over runtime server requirements.

Deliverables: (1) summary of changes per step, (2) verification output for
steps 1–4 and 7, (3) human checklist for steps 5–6, (4) any blockers with
reasons.
