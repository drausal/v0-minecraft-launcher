#!/usr/bin/env bash
# Builds the Cloudflare version into out/: a static export of the pages.
# Next can't export route handlers or middleware, so they are set aside for the build
# and put back afterwards (cloudflare/worker.ts answers /api/* on Cloudflare).
set -euo pipefail
cd "$(dirname "$0")/.."
aside="$(mktemp -d)"
restore() {
  [ -d "$aside/api" ] && mv "$aside/api" app/api
  [ -f "$aside/middleware.ts" ] && mv "$aside/middleware.ts" middleware.ts
  rmdir "$aside" 2>/dev/null || true
}
trap restore EXIT
mv app/api "$aside/api"
mv middleware.ts "$aside/middleware.ts"
rm -rf out
STATIC_EXPORT=1 npx next build
