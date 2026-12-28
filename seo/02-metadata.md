In the kapampangan.vercel.app codebase, for each dictionary entry page generate:

- an independent <title> including the entry word
- a unique meta description
- a <link rel="canonical"> pointing to that page's own absolute URL
- page-specific Open Graph tags (og:title, og:description, og:url)

Verify: confirm two different entry pages produce different titles,
descriptions, and canonical URLs in the raw HTML.

Report: files changed and the verification output.
