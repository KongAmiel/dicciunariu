In the kapampangan.vercel.app codebase, generate sitemap.xml at build time (or
as a static file in the public root) listing all indexable pages: homepage,
translation page, and dictionary entry pages.

- Use absolute URLs only (https://kapampangan.vercel.app/...).
- Include <lastmod> if available.
- Respect limits: max 50,000 URLs and 50MB per file.

Verify: fetch https://kapampangan.vercel.app/sitemap.xml and confirm it returns
valid XML with absolute URLs.

Report: the generation method and a snippet of the output.
