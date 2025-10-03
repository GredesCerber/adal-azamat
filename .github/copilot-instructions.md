## AdalAzamat – AI Contributor Quick Guide
Purpose: enable safe, minimal, idiomatic changes. Prefer surgical diffs over rewrites.

### Architecture (Mental Map)
Frontend (root) React 18 + Vite + Tailwind. Optional Express API in `server/` (own `package.json`). Dev proxy: all HTTP via `/api/*` → `localhost:4000`; prod requires `VITE_API_URL`.
Auth modes: demo (localStorage in `auth.jsx` / `progress.jsx`) and server (JWT + lowdb JSON). PDF certificate ONLY server-side (`server/certificate.js` + template). No client PDF libs allowed.
News system deprecated (placeholder only) – do not reintroduce without restoring server route + rss-parser.

### Core Data Shapes
User `{ id,email,passwordHash,firstName?,lastName?,patronymic?,fullName?,createdAt }`
Progress `{ userId, completedTaskIds: string[], lastPath }` (merges new `completedTaskIds` without duplicates; `lastPath` persists if not supplied)
Attempt `{ id, ts, answers:number[], result { percent, correctCount, total, perQuestion[] } }`
Questions: grouped by `valueKey` in `src/data/questions.js`; metadata in `src/data/values.js` (`valuesMeta`). Extended keyword taxonomy in `src/data/keyTheses.js` (exported categories consumed by `KeyTheses.jsx` & news classifier).

### File Landmarks
Pages: `src/pages/*` (lazy via React.lazy). Prefetch map: `components/Navbar.jsx` → extend for new heavy pages.
Unified layout shell: `components/WideAuraShell.jsx` (prop `topGap`: `normal|compact|tight`; choose smallest only where vertical space is critical).
Animations: shared stagger system via `[data-fade]` utilities in `index.css` + `components/ui/FadeIn.jsx` (use `index` for automatic delay; avoid hardcoded inline keyframes).
API wrapper: `src/api.js` (single choke point). Always add new backend routes here; never use raw `fetch` elsewhere.
Persistence stores: `server/attemptsStore.js`, `server/progressStore.js` (read → mutate → write; keep schemaVersion constant; add migrations if version bump).
Testing: unit & integration in `server/__tests__` and `src/__tests__`. Vitest + supertest. Add new tests close to feature; update CI if adding required services.

### Conventions
Pure ESM (no `require`). Default exports only for pages or one-off visual components; utilities/stores use named exports.
Validate any `valueKey` (see QUESTION_KEYS / values meta) before accepting answers or persisting progress.
Questions & keywords: single sources (`src/data/questions.js`, `src/data/keyTheses.js`). Never duplicate arrays inline.
UI spacing: prefer adjusting `topGap` on `WideAuraShell` instead of ad‑hoc paddings.
Animations: use `<FadeIn index={i}>` not custom inline styles.
Keep changes cohesive (one issue / PR). Avoid cross‑cutting style rewrites.

### Typical Workflows
Install root deps: `npm install`; server deps: `npm --prefix server install`.
Dev frontend: `npm run dev`; full stack: `npm run dev:all` (kills 4000 first); prod preview: `npm run preview:prod`.
Bundle analysis: `npm run analyze`.
Tests: `npm test` (CI runs on push/PR main). Watch: `npm run test:ui`.
Add server dep: run inside `server/` or via `npm --prefix server install <pkg>`; ensure no client PDF libs.

### Extending the API (Safe Path)
1) (Optional) Add store helper (mirror attempts/progress). 2) New route: `server/routes/<feature>.js`. 3) Register in `server/index.js` (after middlewares). 4) Add wrapper in `src/api.js`. 5) Add tests (unit + route). 6) Update README / instructions if user-facing.

### (Deprecated) News System
Removed to reduce complexity. To reintroduce: restore `rss-parser` dep, recreate `server/routes/news.js`, and replace placeholder `KeywordNewsStrip.jsx` with dynamic version (see git history prior to removal).

### Security & Reliability
JWT (7d), bcrypt, domain whitelist: `ALLOWED_DOMAINS`; CORS allowlist: `ALLOWED_ORIGINS` (empty = allow all). Rate limiting: `server/rateLimit.js` (per-IP buckets, dev only). Never expose filesystem paths—return `{ error: msg }`.
No client PDF generation. Modify certificate only via `server/certificate.js` & template PDF.
Progress update semantics: omit `lastPath` to keep existing; duplicates in `completedTaskIds` auto-deduped.

### Pitfalls (Avoid)
Direct `fetch` (bypass api.js); duplicating data arrays; skipping valueKey validation; mixing CommonJS; forgetting `VITE_API_URL` for prod; editing deprecated news system; adding large layout spacers instead of `topGap`; custom ad-hoc animations when `<FadeIn>` suffices.

### Quick References
Certificate: routes `/api/certificate`, `/api/certificate/preview`; template `server/templates/certificate_template.pdf`.
Attempts stats: `/api/tests/stats`; meta: `/api/tests/meta`.
Animation system: `[data-fade]` + `FadeIn.jsx`.
Layout shell: `WideAuraShell.jsx` (use `topGap`).
Modal / accessibility: `components/tests/AttemptReview.jsx`.
Rate limit examples: see `server/rateLimit.js` (authLimiter, attemptsLimiter).

### When Unsure
Search existing pattern (attempts/progress) before adding new store, route, or test. Mirror naming. Keep surface area minimal & incremental.

Feedback welcome—open an issue / comment if something implicit blocks automation.
