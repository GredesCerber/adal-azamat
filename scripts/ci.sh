#!/usr/bin/env bash
# Everything CI runs; run it locally the same way: bash scripts/ci.sh
set -euo pipefail
cd "$(dirname "$0")/.."

npm ci --no-audit --no-fund
(cd server && npm ci --no-audit --no-fund)
(cd client && npm ci --no-audit --no-fund)
npm --prefix server run prisma:generate
npm run lint
npm test
npm run build
