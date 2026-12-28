For kapampangan.vercel.app, run:

    curl -I https://kapampangan.vercel.app

Check for an `x-robots-tag: noindex` header.

Vercel adds noindex to Preview Deployments and generated production URLs (e.g.,
my-app-my-team.vercel.app), but not to the default project domain or custom
domains.

If noindex is present on the production domain, identify why and propose a fix.

Report: the full response headers and your conclusion.
