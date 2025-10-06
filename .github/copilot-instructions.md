## AdalAzamat – AI Contributor Quick Guide
Goal: enable safe, minimal, context‑aware changes. Prefer surgical diffs; never reformat unrelated code.

### 1. Architecture Snapshot
SPA (React 18 + Vite + Tailwind) at repo root. Optional Express API in `server/` (own `package.json`). Dev: `/api/*` proxied to `localhost:4000`. Prod: set `VITE_API_URL` env.
Auth modes: demo (localStorage in `auth.jsx` / `progress.jsx`) OR server (JWT + lowdb JSON stores). PDF certificate only server-side via `server/certificate.js` + template. No client PDF libs.
Removed systems: news/keyTheses taxonomy, dynamic favicon generation, YouTube/galleries.

### 2. Core Data Models
User `{ id,email,passwordHash,firstName?,lastName?,patronymic?,fullName?,createdAt }`
Progress `{ userId, completedTaskIds:string[], lastPath }` (merge: dedupe; omit `lastPath` to keep old)
Attempt `{ id, ts, answers:number[], result { percent, correctCount, total, perQuestion[] } }`
Questions grouped by `valueKey`: `src/data/questions.js`; value meta: `src/data/values.js`.

### 3. Frontend Landmarks
Pages: `src/pages/*` loaded lazily (React.lazy). Prefetch additions go in `components/Navbar.jsx` hover map.
Layout shell: `components/WideAuraShell.jsx` with `topGap` (prefer adjusting gap over ad‑hoc padding).
Animations: `[data-fade]` + `components/ui/FadeIn.jsx` (pass `index`; don’t invent custom keyframes).
API access ONLY through `src/api.js` wrapper (adds auth header, handles errors). Never raw `fetch`.

### 4. Server Landmarks
Routes registered in `server/index.js`; add new file under `server/routes/` then expose via `src/api.js`.
Persistence: `attemptsStore.js`, `progressStore.js` (pattern: read → mutate → write). Keep schema stable; add migration if version changes (none currently needed).
Certificate: `/api/certificate` & `/api/certificate/preview` using `server/certificate.js` + template PDF.

### 5. Workflows
Install root deps: `npm install`; server deps separately: `npm --prefix server install`.
Dev (client only): `npm run dev`; full stack: `npm run dev:all` (port 4000 freed via kill-port).
Prod preview: `npm run preview:prod` (build then serve). Bundle report: `npm run analyze`.
Tests: `npm test` (Vitest) / watch: `npm run test:ui`. Keep new tests near changed code.
Add server dep: `npm --prefix server install <pkg>` (never add PDF client libs).

### 6. Conventions & Style
Pure ESM (no CommonJS). Pages may default-export; utilities/stores use named exports.
Validate `valueKey` before scoring or persisting. Do not duplicate question arrays inline.
Use `<FadeIn index={i}>` for reveal sequences—avoid bespoke animation logic.
Keep PR scope narrow; avoid sweeping formatting or styling passes.

### 7. Security / Semantics
JWT lifetime 7d. Email domain restriction via `ALLOWED_DOMAINS` (empty / * = open). CORS allowlist via `ALLOWED_ORIGINS`.
Never expose filesystem paths; return `{ error: message }` on server errors.
Progress merging: server must dedupe `completedTaskIds`; client may send partial.

### 8. Extending API (Checklist)
1) Create `server/routes/<feature>.js` 2) Register in `server/index.js` 3) Add wrapper fn in `src/api.js` 4) Add tests (route + any store logic) 5) Update README if user-facing.

### 9. Pitfalls to Avoid
Direct `fetch`; unvalidated `valueKey`; introducing client PDF generation; adding deprecated news/keyTheses code; arbitrary padding vs `topGap`; custom animation duplicates; mixing CommonJS; forgetting `VITE_API_URL` in prod.

### 10. Quick References
Rate limiting examples: `server/rateLimit.js`.
Result review modal: `components/tests/AttemptReview.jsx`.
Question rendering: `components/tests/QuestionBlock.jsx`.
Certificate template: `server/templates/certificate_template.pdf`.

### 11. When Unsure
Mirror existing attempt/progress patterns. Search first; prefer smallest viable change. Ask (issue/comment) if a pattern seems absent.

End: Keep diffs focused, keep data single-sourced, keep build/test green.

---
### Agent Ops Addendum (Deep Patterns)
Testing pattern: server route additions → add supertest spec in `server/__tests__`, import store, seed minimal state, assert shape `{ error? }` never leaks internal paths.
Adding a new value/questions: edit `src/data/values.js` (meta) + append array in `src/data/questions.js` (unique `valueKey`). Update any UI listing (Values page) & ensure tests referencing counts adjust. Do not inline arrays in components.
Scoring: Keep `answers.length === questions.length`; reject mismatched lengths early in route logic.
Progress semantics: merging must dedupe; never rely on client order—server enforces uniqueness.
Style/CSS: use Tailwind utilities; if custom class needed, put it in `index.css` under a comment block; run `npm run lint` (stylelint) to validate.
Env usage: only reference `import.meta.env.VITE_*` on client; never access server-only secrets in frontend code.
Diff etiquette: patch only touched responsibility; no broad reformat; preserve import ordering unless adding logically grouped imports.
Safe refactors: prefer pure helper extraction within same file first; if reused 3+ times then new util module.
Dead code detection: search for component/file name before deletion; if only imported and re-exported—remove the chain fully.
Performance: Large new feature? Add lazy page + prefetch entry in `Navbar.jsx`. Avoid adding to initial bundle inadvertently.
Error responses: Always `{ error: string }`; never throw raw error objects to client.
API wrapper: if new endpoint returns array, ensure wrapper returns JSON directly and tests cover network + error path (mock 500 via supertest).
JWT handling: frontend stores token (localStorage); when modifying auth flows, keep backward compatibility with existing stored token key unless migration code added.
Branch naming (suggested): `feat/<slug>` `fix/<slug>` `refactor/<slug>`.
DO NOT: introduce state managers (Redux/MobX), add PDF libs client-side, reintroduce removed systems without explicit spec.
