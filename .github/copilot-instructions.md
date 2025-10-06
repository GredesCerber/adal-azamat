## AdalAzamat – AI Coding Guide (Concise)
Goal: Fast, safe, minimal diffs. Touch only what you must; never broad‑reformat.

### Architecture
React 18 + Vite + Tailwind SPA (root). Optional Express API in `server/` (own `package.json`). Dev proxy: `/api/*` → `127.0.0.1:4000`. Prod: set `VITE_API_URL` (client must NOT hardcode host). Auth: demo (localStorage in `auth.jsx` / `progress.jsx`) or server JWT (lowdb JSON). PDF generation ONLY server‑side (`server/certificate.js` + template). Removed subsystems: news/keyTheses, dynamic favicons, YouTube/gallery.

### Recent Refactors (Oct 2025)
`src/pages/Tests.jsx` replaced by feature slice: `src/features/tests/pages/TestsPage.jsx` + hook `useTestAttempts.js`. Legacy page is a re‑export stub. PASS threshold centralized at `@shared/constants/tests.js` – delete any inline `const PASS_THRESHOLD = 80` you encounter.

### Data Models
User, Progress (dedupe `completedTaskIds`), Attempt `{ id, ts, answers[], result{ percent, correctCount, total, perQuestion[] } }`. Questions grouped by `valueKey` (`src/data/questions.js`), metadata in `src/data/values.js`.

### Frontend Conventions
Use API only via `src/api.js` (adds auth header + error normalization). No raw `fetch`. Layout via `components/WideAuraShell.jsx` (`topGap` instead of ad‑hoc padding). Animations: `<FadeIn index={i}>` + `[data-fade]`; do NOT add custom keyframes unless reused globally. Lazy route pages under `src/pages`. Prefetch: add to hover map in `components/Navbar.jsx`.

### Tests & Hook Strategy
Vitest + RTL. The complex tests logic lives in `useTestAttempts`; unit coverage is a single stable smoke test; richer behaviors validated via page integration. If expanding, extract pure helpers first (percent calc, attempt shaping) to avoid flaky async state assertions.

### Server Patterns
Add route file in `server/routes/`, register in `server/index.js`, then expose wrapper in `src/api.js`. Persistence pattern: read JSON → mutate → write (see `attemptsStore.js`, `progressStore.js`). Always return `{ error: string }` on failure. Validate `valueKey` + `answers.length` early.

### Workflows
Install root deps: `npm install`; server deps: `npm --prefix server install`. Dev (client only): `npm run dev`; full stack: `npm run dev:all`. Prod preview: `npm run preview:prod`. Bundle stats: `npm run analyze`. Tests: `npm test` / watch: `npm run test:ui`. Add server dep with prefix (never add client PDF libs).

### Do / Don’t
Do: keep ESM (no CommonJS), import PASS threshold constant, reuse question banks, small focused patches, search before deleting. Don’t: reintroduce removed features, introduce Redux/MobX, duplicate arrays inline, emit raw errors, add client PDF generation, hardcode base URLs, broad reformat.

### Performance & Structure
Large new feature → lazy page and optional prefetch. Avoid growing initial bundle. Derive UI state (e.g. percent) instead of storing duplicates. Clean dead code only after confirming zero imports.

### Error & Auth Handling
401 → frontend clears session & dispatches `adalazamat:unauthorized`. Keep compatibility with existing localStorage token key. Never expose filesystem paths in API errors.

### Extension Examples
New value/questions: update `src/data/values.js` + append to `src/data/questions.js`, adjust tests referencing counts. New API endpoint: route file → register → wrapper → tests (supertest) → README if user‑visible.

### When Unsure
Mimic existing `useTestAttempts` / progress patterns. Search repo, prefer extracting small helpers over big rewrites. Ask (issue / comment) if no precedent.

End: Minimal diff, single source of truth, green tests.
