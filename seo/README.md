# SEO Implementation — kapampangan.vercel.app

Prompts for an AI coding agent to implement SEO for the Kapampangan–English
dictionary SPA deployed on Vercel.

## How to use
- Single run: feed `00-oneshot-prompt.md` to the agent.
- Step by step: run `01` through `08` in order, one per session.
- Human-only steps (5, 6): use `checklists/`.

## Order of work
1. Prerender/SSR (foundation — do this first)
2. Per-page metadata
3. sitemap.xml
4. JSON-LD
5. Google Search Console (human + agent)
6. Bing Webmaster Tools (human + agent)
7. Vercel header check
8. Monitoring

## Constraints (apply to every prompt)
- Do not fabricate Kapampangan words or definitions.
- Do not add login walls, API keys, or paid services.
- Keep all existing lookup and translation working.
- Prefer build-time solutions over runtime server requirements.
