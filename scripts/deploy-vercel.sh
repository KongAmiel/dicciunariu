#!/usr/bin/env bash
# Deploy the production site to Vercel (kapampangan.vercel.app).
#
#   VERCEL_TOKEN=... ./scripts/deploy-vercel.sh
#
# The token must be a Vercel token for the team that owns the project. The
# project is already linked in .vercel/project.json.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${VERCEL_TOKEN:-}" ]; then
  echo "VERCEL_TOKEN is not set." >&2
  echo "Make a token in Vercel: Settings -> Tokens. Save it as a project secret." >&2
  exit 1
fi

npm run build:vercel
cd dist-vercel
npx --yes vercel@latest deploy --prod --yes
