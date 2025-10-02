# AI Assistant Instructions for AdalAzamat

Purpose: Quickly orient an AI coding agent so it can produce correct, idiomatic changes with minimal back‑and‑forth.

## 1. High-Level Architecture
- Monorepo style but simple: root = frontend (React + Vite + Tailwind). Optional Express server lives in `server/` with its own `package.json`.
- Frontend accesses backend only via `/api/*` (Vite dev proxy) or `VITE_API_URL` in prod.
- State: Auth + progress client demo (localStorage) OR real server (JWT). Test attempts & progress persisted server-side in JSON (lowdb) in `server/data/`.
- Tests feature: question banks centralized (`src/data/questions.js`), UI split into small components under `src/components/tests/`.
- Certificate generation: only server-side (pdf-lib) using template PDF in `server/templates/`.

## 2. Key Directories & Files
- `src/pages/` – route-level pages. Lazy loaded via React Router (see dynamic imports in `Navbar.jsx` prefetch map).
- `src/components/` – UI components. Tests subfolder contains QuestionBlock, AttemptsList, AttemptReview (modal), etc.
- `src/auth.jsx` – demo auth logic (local mode) + context hook.
- `src/progress.jsx` – client progress context (mirrors server endpoints when API present).
- `src/api.js` – thin wrapper around fetch for API endpoints (add new endpoints here consistently).
- `server/index.js` – Express bootstrap (CORS, JWT auth middleware, routes registration, logging, rate limiting).
- `server/routes/*.js` – REST endpoints (auth, progress, attempts, certificate). Keep validation & error handling here.
- `server/attemptsStore.js`, `progressStore.js` – lowdb helpers (no migrations; schema intentionally minimal).
- `server/certificate.js` – PDF generation (pdf-lib + fontkit). Avoid adding jsPDF client code.
- `tailwind.config.js` – utility styling; purge paths already tuned; extend here for new design tokens.

## 3. Data & Domain Models
- User (server): `{ id, email, passwordHash, names..., createdAt }` stored in lowdb main db.
- Progress: `{ userId, completedTaskIds: string[], lastPath: string }` stored separately (`progress.json`).
- Test Attempt: `{ id, ts, answers: number[], result{ percent, correctCount, total, perQuestion[...] } }` (may be simplified later to derive result on demand).
- Question: `{ q, options: string[], correct: number }` grouped by valueKey.
- Values metadata: `valuesMeta` array with `{ key, label }` used for tabs.

## 4. Conventions & Patterns
- ESM everywhere ("type": "module"). Do not introduce CommonJS requires.
- Use named exports for stores & utilities; default export for React pages/components only when they represent a route.
- Validation: Always whitelist `valueKey` against `valuesMeta` or route-level list before reading attempts/progress.
- Error handling: Throw or next(err); centralized handler returns JSON `{ error }`.
- Auth-required routes use middleware that extracts JWT from `Authorization: Bearer` header.
- Rate limiters keyed by IP + route class (see `server/rateLimit.js`). Reuse existing helper rather than re-implementing.
- Frontend network calls must go through `api.js` to keep headers / auth token logic centralized.
- Question UI: Avoid embedding raw question arrays in pages; extend `src/data/questions.js` instead.
- Styling: Prefer Tailwind utility classes; if repeating >3 times, create a small component or helper function.
- No client-side PDF creation; keep a single source (server/certificate.js) to prevent divergence.

## 5. Build & Run Workflows
- Dev both client + server: `npm run dev:all` (generates favicons, starts server at 4000 & Vite at 5173/auto).
- Server only: `npm --prefix server run dev`.
- Production preview: `npm run preview:prod` or manually `npm run build && npm run preview`.
- Bundle analysis: `npm run analyze` -> opens stats HTML.
- Adding a server dependency: run inside `server/` (`npm i <pkg>`), not root.
- Environment: copy `server/.env.example` -> `.env`; ensure `JWT_SECRET` set for auth flows.

## 6. Extending API Safely (Example)
1. Define store/helper if persistent data needed (follow pattern in attemptsStore.js).
2. Add route file under `server/routes/yourthing.js` exporting a router.
3. Register it in `server/index.js` after auth middleware.
4. Add corresponding method in `src/api.js` (handle token header) & call from a React component / context.
5. Update README if public endpoint.

Example snippet (route):
```js
import { Router } from 'express'
const router = Router()
router.get('/ping', (req,res)=>res.json({ ok:true }))
export default router
```
Then in `index.js`: `import ping from './routes/ping.js'; app.use('/api/ping', ping)`.

## 7. Frontend Additions Guidelines
- For new global state, prefer creating a context file similar to `auth.jsx` or `progress.jsx`.
- For modal/dialogs, follow pattern in `AttemptReview.jsx` (backdrop, focus management, Escape, click-outside).
- For progress-like bars or repeated logic: factor into reusable component under `components/`.

## 8. Performance Considerations
- Use dynamic imports with prefetch (see `Navbar.jsx`) for new large pages.
- Keep question banks small; if they grow large, consider server pagination or lazy chunking.
- Avoid re-reading entire attempts file on every add; existing store functions already append then write.

## 9. Security Notes
- Never log raw passwords. Use bcrypt on server only.
- Respect `ALLOWED_DOMAINS` & `ALLOWED_ORIGINS` when adding auth flows.
- Do not expose internal store file paths via responses.

## 10. Common Pitfalls (Avoid)
- Forgetting to import `NODE_ENV` or config from `server/config.js` (causes ReferenceError).
- Writing direct fetch in components (bypasses auth headers).
- Mixing migrations back in—legacy migration code was intentionally removed.
- Adding duplicate question definitions inside pages.

## 11. Quick Reference Table
| Task | Where to look |
|------|---------------|
| Add test questions | `src/data/questions.js` |
| New API route | `server/routes/*` + register in `server/index.js` |
| Persist attempts | `server/attemptsStore.js` |
| Generate PDF | `server/certificate.js` |
| Auth token logic | `src/api.js`, `auth.jsx` |
| UI Tabs / Prefetch | `components/Navbar.jsx` |

## 12. When Unsure
Search the repo for a similar pattern (e.g. "attempts" or "progress") and mirror its structure. Keep changes minimal & cohesive per commit (one feature or fix).

---
Feedback welcome: clarify anything missing (tests? design tokens? dark mode plan) and this file can be iterated.
