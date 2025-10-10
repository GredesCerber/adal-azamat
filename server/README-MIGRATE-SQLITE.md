Legacy LowDB → SQLite Migration (Prisma)

Overview
- The Express server now persists users, progress, and attempts through Prisma + SQLite by default. This document is only needed if you still have historical LowDB JSON exports that must be imported into SQLite.

Quick steps (local)
1. Ensure Prisma tooling is installed (comes with the repo):
   npm --prefix server install
2. Point Prisma at your target SQLite database and push the schema (stay at repo root for the sample below):
   Set-Item Env:DATABASE_URL "file:./server/prisma/dev.db"
   npx --prefix server prisma db push --schema server/prisma/schema.sqlite.prisma --skip-generate
   # If you run the command from within `server/`, use `file:./prisma/dev.db` instead.
3. Run the migration script to import existing JSON snapshots (expects files in `server/data/`):
   node server/migrate-json-to-sqlite.js

Notes
- The migration script backs up `server/data/*.json` to `*.bak.<timestamp>` before writing to SQLite.
- JSON files are no longer used at runtime. After verifying the data in SQLite, you can safely delete the legacy JSON backups.
- Vitest suites already spin up isolated SQLite databases via `prismaTestUtils.mjs`; no additional LowDB configuration is required for testing.

Safety
- The migration is idempotent for users (skips existing emails).
- Progress includes `completedTaskIds`, `passedTestKeys`, and `lastPath` (JSON columns) mapped 1:1 from `progress.json`.
- Attempts store `valueKey`, `answers[]`, `result`, original timestamp metadata (`createdAt` + `ts` bigint), and preserve legacy attempt IDs to keep `/api/tests/attempts` lookups working.
