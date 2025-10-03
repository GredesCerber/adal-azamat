## AdalAzamat – AI Contributor Quick Guide
Concise project knowledge so an AI agent can make safe, idiomatic changes fast. Keep edits minimal, cohesive, and aligned with existing patterns.

### 1. Architecture & Runtime
- Frontend (root) React 18 + Vite + Tailwind. Optional Express API in `server/` (own `package.json`).
- Dev proxy: all network calls use `/api/*` (Vite rewrites to `http://localhost:4000`). In prod set `VITE_API_URL`.
- Two auth modes: (a) demo (localStorage via `auth.jsx`, `progress.jsx`) (b) real server (JWT, lowdb JSON stores).
- Certificate PDF generated ONLY server-side (`server/certificate.js` + template in `server/templates/`). No client PDF libs.

### 2. Key Data Shapes
- User: `{ id, email, passwordHash, firstName?, lastName?, patronymic?, fullName?, createdAt }`.
- Progress: `{ userId, completedTaskIds: string[], lastPath }`.
- Attempt: `{ id, ts, answers: number[], result { percent, correctCount, total, perQuestion[] } }`.
- Questions grouped by `valueKey` in `src/data/questions.js`; tab metadata in `src/data/values.js` (`valuesMeta`).

#### Value Keys (эмодзи / идеологемы)
Triad (часто упоминаемая основа):
- `labor` – Трудолюбие и профессионализм 🛠️
- `independence` – Независимость и патриотизм 🕊️🇰🇿
- `unity` – Единство и солидарность 🤝

Остальные для полноты:
- `justice` – Справедливость и ответственность ⚖️
- `law` – Закон и порядок 📜🛡️
- `creation` – Созидание и новаторство 💡🚀

### 3. Where Things Live
- Pages: `src/pages/*` (lazy loaded). Prefetch map & dynamic imports: `components/Navbar.jsx`.
- Test UI: `src/components/tests/` (QuestionBlock, AttemptsList, AttemptReview modal pattern = backdrop + Escape + click-outside).
- Auth / Progress contexts: `src/auth.jsx`, `src/progress.jsx`.
- API wrapper: `src/api.js` (all fetches go here; add new endpoints here ONLY).
- Server entry & wiring: `server/index.js`; routes in `server/routes/*.js` (auth, progress, attempts, certificate).
- Persistence helpers: `server/attemptsStore.js`, `server/progressStore.js` (lowdb append + write pattern).
- Rate limiting: `server/rateLimit.js` (reuse, don’t reimplement).

### 4. Conventions
- Pure ESM everywhere. Do not add `require`.
- Default export only for route-level React pages or single-purpose visual components; helpers/stores use named exports.
- Always whitelist `valueKey` against `valuesMeta` before reading/writing attempts/progress.
- No direct `fetch` in components—import and extend functions in `api.js`.
- Tailwind utilities first; extract a small component if a utility cluster repeats >3 times.
- Single source of truth for questions: modify `src/data/questions.js` (never inline arrays in pages).

### 5. Typical Workflows
- Install: `npm install` (root) + if server used: `npm --prefix server install`.
- Dev (frontend only): `npm run dev`; full stack: `npm run dev:all` (also runs favicons build).
- Preview prod: `npm run preview:prod` (build + preview). Bundle stats: `npm run analyze`.
- Add server dep: run inside `server/` directory (not root) `npm i <pkg>`.
- Environment: copy `server/.env.example` → `.env`; set `JWT_SECRET` before auth tests.

### 6. Extending the API (Safe Sequence)
1. (Optional) Add persistence helper (mirror attempts/progress pattern) if new stored data.
2. Create route in `server/routes/<feature>.js` exporting an Express router.
3. Register in `server/index.js` with `app.use('/api/<feature>', router)` after auth middleware if protected.
4. Add a function in `src/api.js` using the shared token logic.
5. Consume from a context or component (avoid duplicating auth logic).

### 7. Performance & Reliability Notes
- Code splitting via React.lazy already in place—follow existing dynamic import style.
- Prefetch new heavy pages: extend the hover prefetch map in `Navbar.jsx`.
- Avoid full file rewrites for attempts/progress; helper functions already append & persist efficiently.

### 8. Security Highlights
- Server: bcrypt password hashes, JWT (7d). Respect `ALLOWED_DOMAINS` & `ALLOWED_ORIGINS`.
- Never expose internal file paths; respond with structured JSON `{ error: message }`.
- Do not reintroduce client PDF generation or deprecated migration code.

### 9. Common Pitfalls (Don’t Do)
- Direct `fetch` instead of `api.js`.
- Duplicate question sets inside a page.
- Skipping `valuesMeta` validation on `valueKey`.
- Mixing CommonJS modules.
- Forgetting to set `VITE_API_URL` in prod (causes `/api` calls to wrong host).

### 10. Quick Pointers
- Add test questions: `src/data/questions.js`.
- Certificate logic: `server/certificate.js` + `server/templates/certificate_template.pdf`.
- Auth token handling: `src/api.js` + `src/auth.jsx`.
- Modal accessibility pattern: `AttemptReview.jsx`.

### 11. When Unsure
Search for a similar pattern (e.g. “attempts”, “progress”). Mirror style & minimal surface area. Keep PRs focused (one feature / fix).

Feedback welcome—request additions if something critical feels implicit or tribal.
