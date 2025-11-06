# Project Architecture (Phase 1 Refactor)

## Goals
- Reduce coupling & improve discoverability.
- Group domain logic per feature (values, tests, activities, certificate).
- Provide a stable shared layer (layout/ui/context/api/i18n).
- Keep diffs surgical; avoid mass rewrites.

## Target Structure (Incremental)
```
src/
  app/                # App shell: App.jsx, routing, providers
  features/
    values/
    tests/
    activities/
    certificate/
  shared/
    layout/           # Navbar, WideAuraShell
    ui/               # Generic presentational atoms (Button, FadeIn, AnimatedHeight, etc.)
    context/          # auth, progress
    api/              # api wrapper & per-domain adapters (planned)
    i18n/             # i18n setup
    utils/            # Generic pure helpers (future)
  styles/             # Global CSS (Tailwind index.css stays for now)
```

## Migration Phases
1. Phase 1 (NOW): Add docs, move `App.jsx` → `app/`, introduce `shared/` folders, move layout/ui/context incrementally using re-export stubs to keep existing import paths working.
2. Phase 2: Move feature pages & data into `features/*` with minimal path updates. Add barrel `index.js` where useful.
3. Phase 3: Introduce path aliases (e.g. `@shared`, `@features`, `@app`) in `vite.config.js` once moves stable.
4. Phase 4: Split `api.js` into domain modules (testsApi, progressApi, etc.).
5. Phase 5: Optional TypeScript layer / Storybook for UI.

## Conventions
- Pages live under their feature: `features/tests/pages/TestsPage.jsx` (legacy route components can remain exported with original names until router updated).
- Shared UI components must be pure (no business logic or data fetching).
- Contexts expose a stable hook `useX()`; keep shape documented with inline JSDoc.
- Avoid upward imports: `shared/*` never imports from `features/*`.

## Re-export Strategy
During transition we place one-line forwarding modules at old paths if widely referenced, then remove after all imports updated.

## Testing & Validation
- After each phase: `npm run build` & `npm test`.
- No large code style churn (to keep historical blame clear).

## Future Enhancements (Post-Refactor)
- Add `@testing-library/jest-dom` custom matchers central setup (already partly there with vitest.setup).
- Lint rule to forbid relative deep traversals (`../../../../`).
- Domain-specific analytics hooks in `shared/hooks`.

---
Generated automatically – adjust freely as project evolves.

## Path Aliases (Introduced)
Defined in `vite.config.js`:

```
@shared      → /src/shared
@components  → /src/components   (legacy fallback; to be removed after full migration)
@ui          → /src/shared/ui
```

Usage Guidelines:
- Prefer `@shared/layout/*` for layout shells (e.g. Navbar, WideAuraShell).
- Prefer `@shared/ui/*` for generic visual primitives (Button, FadeIn, AnimatedHeight).
- Do NOT import feature code from `@shared/*` (one-way dependency only).
- Gradually replace deep relative paths (`../../shared/ui/...`) with aliases during normal touch-ups (avoid giant mechanical commit).
- Once all consumers updated, remove `@components` alias and the old re-export stubs under `src/components`.

Planned Future Aliases:
- `@features` → `/src/features`
- `@data` → `/src/data` (optional; only if data imports become noisy)
- `@app` → `/src/app`

Cleanup Checklist (later phase):
1. Search for `../components/` imports – replace with alias path.
2. Remove re-export stub files after zero references remain.
3. Drop `@components` alias from Vite config.
4. Update this doc (mark aliases as FINAL).

## Phase 2 Progress Log
Date: 2025-10-07
- Added aliases: `@features` (plus earlier `@shared`, `@ui`).
- Scaffolding created: `features/auth`, `features/progress`, `features/tests/components` with re-export index files.
- `Tests.jsx` updated to consume `@features/tests/components` & shared layout/ui aliases.
- All tests green post-migration (41 passing).
- Next candidate moves: physically relocate test components into `features/tests/components` and convert legacy paths to re-exports.

### Update (Values Enhancements)
- Moved `Sparkline` to `shared/ui` (legacy file still source-of-truth via re-export for now).
- Enhanced `Values.jsx`: overall progress bar, status badges, placeholder best % & sparkline.
- Added `ValuesPage.test.jsx` smoke test.
- Pending: replace placeholder bestPercent & sparkline data with real aggregated attempts (needs future stats hook).

### Update (Values Real Stats) – 2025-10-07
- Implemented real attempts aggregation on `Values.jsx` using single fetch `api.getAllTestAttempts()` when user present.
- Computed per-value: `bestPercent`, full `history` (percent sequence), `attempts` count (available in stats object for future UI).
- Replaced placeholder 60/70/80 sparkline with real history (empty when no attempts).
- Added loading fallback label while fetching attempts.
- Left potential future optimization: truncate history to last N (e.g. 25) if performance/layout needs.

### Rollback / Separation Note – 2025-10-07 (later same day)
Decision: Keep `Values` page strictly informational (descriptions, summaries, navigation). Test analytics (attempt histories, best % etc.) belong exclusively to the `Tests` page to avoid coupling domain learning content with assessment mechanics.
Actions:
- Removed progress bar, pass badges, sparkline & attempts fetch from `Values.jsx`.
- Restored a clean card list (title + summary + "Подробнее").
- Adjusted `ValuesPage.test.jsx` to assert intro text & presence of value headings instead of progress metrics.
- Future placement for per-value test stats (if needed): a dedicated section within each Value detail page OR the existing Tests dashboard.

Upcoming (Values Enhancements Draft – next phase):
- Aggregated progress bar (tests passed / total) at top of Values page.
- Mini-stat cards per value (status, best %, attempts count).
- Expandable examples/usage accordion.
- Use Sparkline (move to `@shared/ui/Sparkline.jsx`).
- Badge semantics: passed (≥80%), in-progress, locked (if prerequisite concept added later).

### Reliability Update – Offline Fallback (Tests Page) – 2025-10-07
Implemented a graceful offline mode on `Tests.jsx`:
- When initial attempts load or save fails (network/server down), the page enters `offlineMode`.
- User can still answer questions; local scoring runs client-side and a synthetic attempt (id prefixed `local-`) is appended only in-memory.
- A yellow banner informs the user that history isn’t persisted until connectivity returns (refresh to sync later).
- No server schema changes; purely client resilience.

Rationale: Prevent UX dead-end when backend unavailable (previously a failed save produced blocking alert and no feedback).

Future Enhancements (optional):
- Persist unsent local attempts in `localStorage` and replay upon reconnect.
- Add a retry button / exponential backoff indicator.
- Visual distinction (icon) between persisted and local attempts.

### Dev Environment Stability – Port Management (Script A) – 2025-11-06
`npm run dev:all` now relies on `scripts/dev-server.js` to detect whether the API port (`4510`) is already occupied before spawning the Express app. The command no longer calls `npx kill-port`; instead it:
- keeps an existing backend instance alive if it is already running (handy when the API is started independently);
- starts a fresh server only when the port is free.

Vite’s default dev port is pinned to `5210` (overridable via `VITE_PORT`). Proxy config reads the same env to stay aligned.

Maintenance Note: If a future change introduces multiple API instances, revisit `scripts/dev-server.js` to add friendlier logging or explicit PID attachment.

### Context Relocation – 2025-10-07
`auth.jsx` and `progress.jsx` logic moved to `src/shared/context/auth/AuthProvider.jsx` and `src/shared/context/progress/ProgressProvider.jsx` respectively.
Root files now serve as legacy re-export stubs to avoid breaking existing imports; plan: remove stubs after all imports updated to alias or shared path.
Added barrel `src/shared/context/index.js` for unified imports.

### Phase 1 Increment – Shared Constants & Logger (2025-10-07)
Added `src/shared/constants/`:
- `storageKeys.js` – central source for localStorage keys (avoids typos & eases renames).
- `tests.js` – `PASS_THRESHOLD` (currently 80). Future: could load from server config.

Added `src/shared/utils/logger.js`:
- Minimal structured JSON line logger with `info|warn|error|debug`.
- `debug` suppressed in production (Vite `import.meta.env.MODE === 'production'`).
- To adopt incrementally: replace scattered `console.log` when touching files; avoid bulk mechanical diff.

Refactors:
- `auth.jsx` now imports keys from `storageKeys.js`.

Planned follow-up (Phase 2):
- Move `auth.jsx` & `progress.jsx` into `shared/context/*` directories with index re-exports.
- Introduce feature-sliced pages under `features/<domain>/pages` with transitional stubs in `pages/`.
