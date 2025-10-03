## AdalAzamat – AI Contributor Quick Guide
Purpose: let an AI make safe, minimal, idiomatic changes fast. Prefer surgical diffs over rewrites.

### Architecture (Mental Map)
Frontend (root) React 18 + Vite + Tailwind. Optional Express API in `server/` (own `package.json`). Dev proxy: all HTTP via `/api/*` → `localhost:4000`; prod needs `VITE_API_URL`.
Auth has two modes: demo (localStorage in `auth.jsx` / `progress.jsx`) and server (JWT + lowdb JSON). PDF certificate ONLY server-side (`server/certificate.js` + template). No client PDF libs.
News subsystem: temporarily removed (placeholder only). Old backend route `server/routes/news.js` and RSS dependency deleted; `KeywordNewsStrip.jsx` now static.

### Core Data Shapes
User `{ id,email,passwordHash,firstName?,lastName?,patronymic?,fullName?,createdAt }`
Progress `{ userId, completedTaskIds: string[], lastPath }`
Attempt `{ id, ts, answers:number[], result { percent, correctCount, total, perQuestion[] } }`
Questions: grouped by `valueKey` in `src/data/questions.js`; metadata in `src/data/values.js` (`valuesMeta`). Extended keyword taxonomy in `src/data/keyTheses.js` (exported categories consumed by `KeyTheses.jsx` & news classifier).

### File Landmarks
Pages: `src/pages/*` (lazy via React.lazy). Prefetch map lives in `components/Navbar.jsx` (extend for new heavy pages).
Testing UI components: `src/components/tests/*` (modal pattern in `AttemptReview.jsx`).
API wrapper: `src/api.js` (single choke point; never fetch directly in components). Add new endpoint here when creating routes.
Persistence helpers: `server/attemptsStore.js`, `server/progressStore.js` (append + write; mirror pattern for new stores).

### Conventions
Pure ESM (no `require`). Default exports ONLY for page-level or single visual component; utilities/stores use named exports.
Always validate any `valueKey` against `valuesMeta` before read/write or attempt creation.
Questions & keywords: single sources (`src/data/questions.js`, `src/data/keyTheses.js`). Do not inline duplicates.
Tailwind first; extract a component if repeating >3 similar utility clusters.
Keep changes cohesive (one feature / fix per PR / commit message).

### Typical Workflows
Install root deps: `npm install`; install server deps: `npm --prefix server install`.
Run frontend: `npm run dev`; full stack: `npm run dev:all`; analyze bundle: `npm run analyze`; prod preview: `npm run preview:prod`.
Add server dep: run inside `server/` dir. Copy `server/.env.example` → `.env` and set `JWT_SECRET`.

### Extending the API (Safe Path)
1) (Optional) Add store helper (mirror attempts/progress). 2) New route file `server/routes/<feature>.js`. 3) Register in `server/index.js`. 4) Add wrapper in `src/api.js` (reuse auth token logic). 5) Consume from component/context.

### (Deprecated) News System
Removed to reduce complexity. To reintroduce: restore `rss-parser` dep, recreate `server/routes/news.js`, and replace placeholder `KeywordNewsStrip.jsx` with dynamic version (see git history prior to removal).

### Security & Reliability
JWT (7d), bcrypt hashes, domain whitelist: `ALLOWED_DOMAINS`; CORS via `ALLOWED_ORIGINS`. Rate limiting central: `server/rateLimit.js`. Never expose filesystem paths—respond `{ error: msg }`.
Do not reintroduce client PDF generation. Avoid rewriting full JSON stores—append through helpers.

### Pitfalls (Avoid)
Direct `fetch` instead of `src/api.js`; duplicating questions/keywords; skipping `valuesMeta` validation; mixing CommonJS; forgetting `VITE_API_URL` in prod; editing news logic to depend on browser-only APIs server-side.

### Quick References
Certificate: route `/api/certificate` & template `server/templates/certificate_template.pdf`.
Modal/accessibility pattern: `AttemptReview.jsx`.
Keyword images + fallback logic: `KeyTheses.jsx`.

### When Unsure
Search for an existing pattern (attempts, progress). Mirror style & naming. Keep surface area minimal.

Feedback welcome—open an issue / comment if something implicit blocks automation.
