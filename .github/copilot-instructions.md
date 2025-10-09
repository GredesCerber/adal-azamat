## AdalAzamat – AI Coding Guide
Goal: keep patches surgical and aligned with existing patterns; never broad‑reformat.

### Architecture snapshot
- Root: React 18 + Vite 5 + Tailwind SPA (`src/`), optional Express API under `server/` (own `package.json`).
- Dev: Vite proxies `/api` → `127.0.0.1:4000`; prod must consume `import.meta.env.VITE_API_URL` (never hardcode hosts).
- PDF certificates live server-side only (`server/certificate.js` + `templates/certificate_template.pdf`). Client PDF libs were removed for bundle size.

### Module layout & aliases
- Path aliases (`vite.config.js`): `@shared` → `src/shared`, `@features` → `src/features`, `@components` legacy bridge, `@ui` for shared UI.
- Legacy entry points (`src/auth.jsx`, `src/progress.jsx`, `src/pages/Tests.jsx`) are stubs—import from the new feature slices instead.
- Questions & value metadata live in `src/data/{questions,values}.js`; reuse them rather than duplicating arrays.

### Auth & progress model
- Auth context in `shared/context/auth/AuthProvider.jsx` handles local demo storage + server JWT fallback; it normalizes emails to lowercase and restricts demo domains (`gmail.com`, `mail.ru`).
- Session data lives under keys defined in `shared/constants/storageKeys.js`; don’t invent new localStorage names.
- Progress persistence (`shared/context/progress/ProgressProvider.jsx`) dedupes `completedTaskIds`, tracks `passedTestKeys`, and throttles API updates—extend via its helpers instead of manual localStorage writes.

### Tests feature refactor (Oct 2025)
- New page: `features/tests/pages/TestsPage.jsx`; hook `useTestAttempts.js` owns fetching, caching, offline fallbacks, and `PASS_THRESHOLD` logic (import from `@shared/constants/tests.js`).
- When adding attempt logic, update `server/attemptsStore.js` + API wrappers and ensure offline mode still synthesizes attempts correctly.

### Client-side patterns
- Fetch exclusively through `src/api.js`; it injects bearer tokens, handles 401 by dispatching `adalazamat:unauthorized`, and supports PDF responses.
- Use `shared/layout/WideAuraShell.jsx` for layout spacing (`topGap` prop) and `shared/layout/Navbar.jsx` for the hover prefetch map.
- Shared animations rely on `<FadeIn>` + `[data-fade]`; avoid bespoke keyframes unless they’re promoted to a shared utility.

### Server expectations
- Add routes in `server/routes/` and register them in `server/index.js`; persistence utilities follow “read JSON → mutate → write” (`attemptsStore.js`, `progressStore.js`).
- Validate `valueKey`, array lengths, and auth before mutating; respond with `{ error: string }` on failure to satisfy client error handling.

### Workflows & scripts
- Install client deps with `npm install`; server deps with `npm --prefix server install` (auto-run inside `npm run dev:all`).
- Development: `npm run dev` (client only) or `npm run dev:all` (kills busy ports, installs server deps, runs server+client).
- QA: `npm run preview:prod` (build + preview), `npm run analyze` (bundle stats), `npm test` / `npm run test:ui` (Vitest + RTL), `npm run clean:tmp[:dry]` for temp folders.
- Lint styles via `npm run lint`; CI workflow (`.github/workflows/tests.yml`) blocks merges on failures.

### Guardrails
- Keep everything ESM; do not reintroduce removed news/YouTube/gallery subsystems or client-side PDF generation.
- Use existing constants (`PASS_THRESHOLD`, storage keys) and context helpers instead of new globals.
- Prefer lazy-loaded routes for sizable features to avoid inflating the initial bundle; remove dead code only after confirming zero imports.

### When unsure
- Mirror nearby code (e.g., progress or tests hooks), search before deleting, and keep diffs minimal. Reach out if behaviour isn’t covered by existing patterns.
