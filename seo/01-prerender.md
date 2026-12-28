In the kapampangan.vercel.app codebase (Vite/React SPA, deployed on Vercel),
determine the current rendering mode: check package.json, build config, and
whether index.html contains dictionary entry content or only an empty root div.

Then implement prerendering for dictionary entry routes so the entry word,
definition, and metadata appear in the initial HTML response (not only after
JavaScript runs). Acceptable approaches: build-time static HTML generation per
route, or a Vite SSR/prerender plugin.

Verify: run the production build, curl a deployed entry URL (or read the
generated file), and confirm the entry word and definition are in the raw HTML
source — not just in the JS bundle.

Report: files changed, approach chosen, and a snippet of the verified HTML.
