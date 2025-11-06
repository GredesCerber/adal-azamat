## AdalAzamat – AI Coding Guide
Goal: keep patches surgical and aligned with existing patterns; prefer small, reversible edits.

### Quick architecture snapshot
- Client: React 18 + Vite 5 + Tailwind (SPA under `src/`). Entry via `main.jsx` → `App.jsx` routes. Vite aliases in `vite.config.js` (`@shared`, `@features`, `@components`, `@ui`).
- Server: Optional Express API in `server/` (separate package.json). Persistence uses Prisma + SQLite by default (`server/prisma/schema.sqlite.prisma` → `server/prisma/dev.db`).
- PDF certificates are generated server-side only (`server/certificate.js` + `server/templates/certificate_template.pdf`). Do not reintroduce client-side PDF generation.

### Data layer & Prisma notes (important)
- Canonical schema and DB live in `server/prisma/`.
- Prisma client lifecycle is managed in `server/prismaClient.js` via `configurePrisma`, `getPrisma`, `resetPrisma` — use these helpers when writing server code or tests.
- Tests run isolated SQLite instances via `server/__tests__/prismaTestUtils.mjs`. That helper runs `prisma db push` with a temporary `DATABASE_URL` and then calls `configurePrisma` to point the client to the test DB. Avoid running `prisma` CLI from the repo root without `--schema` (it can create nested `prisma/` folders).

### Server conventions
- Add new API routes under `server/routes/` and register them in `server/index.js` with the existing modular pattern (registerXxxRoutes(app, deps)).
- Stores live as small modules (e.g., `attemptsStore.js`, `progressStore.js`) and expose init/update helpers. Prefer using Prisma-backed stores found in `server/*Store.js` as templates.
- Validation: endpoints return { error: string } on client-visible failures. Follow existing response shapes to keep frontend error handling working.

### Test & CI specifics
- All tests run with Vitest from repo root (`npm test`). Server tests rely on `prismaTestUtils.mjs` to create ephemeral SQLite DBs in `tmp/prisma-tests`.
- On Windows the test helper invokes the Prisma entrypoint via Node (works cross-platform). When troubleshooting tests, check `tmp/prisma-tests/*.sqlite` files and `server/node_modules/.prisma` output.
- After test runs `npm run posttest` clears `tmp/` (see `scripts/cleanup-tmp.mjs`).

### Developer workflows (concrete commands)
- Install client deps: `npm install` (root).
- Install server deps: `npm --prefix server install` (or run `npm run server:install`).
- Dev (client only): `npm run dev`.
- Dev (client + API): `npm run dev:all` (installs server deps, then starts guarded API on 4510 + Vite on 5210 via `concurrently`).
- Run tests: `npm test` (Vitest).
- Generate / push Prisma schema (server): from `server/` run `npm run prisma:generate` / `npm run prisma:push` — or use `npx --prefix server prisma db push --schema server/prisma/schema.sqlite.prisma` from repo root.
- Migrate legacy JSON: `node server/migrate-json-to-sqlite.js` (it backs up `server/data/*.json`).

### Project-specific patterns & gotchas
- Client fetch wrapper: `src/api.js` injects tokens and converts PDF responses — always use it rather than calling fetch directly.
- Auth flow: `shared/context/auth/AuthProvider.jsx` normalizes emails and dispatches `adalazamat:unauthorized` on 401 — tests and components rely on this event.
- Progress merging: `ProgressProvider` dedupes completedTaskIds and throttles server updates; follow its helpers to avoid race conditions.
- Do not reintroduce client-side PDF libs; certificate generation is server-only.

### Files to reference when coding
- Client: `src/api.js`, `src/shared/context/auth/AuthProvider.jsx`, `src/shared/context/progress/ProgressProvider.jsx`, `src/data/questions.js`, `src/data/values.js`.
- Server: `server/index.js`, `server/prismaClient.js`, `server/attemptsStore.js`, `server/progressStore.js`, `server/routes/*.js`, `server/__tests__/prismaTestUtils.mjs`.

### Small editing rules
- Keep diffs minimal: prefer single-file edits. Avoid reformatting unrelated files.
- Preserve public API shapes (route payloads, JSON response formats) unless explicitly requested and accompanied by frontend changes.
- When adding dependencies, prefer adding them to `server/package.json` (server-only) or root `package.json` when used by client.

If anything in this doc is unclear or you want me to expand examples (e.g., a template for adding a new Prisma-backed store + tests), tell me which area to expand and I will update this file.
