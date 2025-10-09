# Duplicate Logic Audit

_Date: 2025-10-09_

## Summary
This document highlights the primary areas where logic or UI structures are duplicated across the AdalAzamat codebase. Each item includes recommended follow-up actions to help consolidate the behavior into shared helpers or modules.

| Area | Locations | Observation | Suggested Action |
| ---- | --------- | ----------- | ---------------- |
| Progress merge logic | `src/shared/context/auth/AuthProvider.jsx` (`mergeAnonymousProgress`) and `server/progressStore.js` (`updateProgress`) | Both implementations manually dedupe `completedTaskIds` and `passedTestKeys` and pick `lastPath`, but they evolve separately. | Extract a shared utility (e.g., `@shared/utils/mergeProgress.js`) consumed by both client demo mode and server store to keep rules in sync. |
| Test results rendering | `src/features/tests/components/AttemptReview.jsx` and the results section of `src/features/tests/pages/TestsPage.jsx` | The UI that renders per-question outcome cards is almost identical in markup and state handling. | Promote a shared `AttemptResultList` component that accepts attempts/questions and centralizes the card template + accessibility attributes. |
| Route metadata lists | `src/shared/layout/Navbar.jsx` (`navItems` + `prefetchMap`) versus the router definitions in `src/app/App.jsx` | Navigation entries, labels, and prefetch targets are hard-coded in multiple places, increasing the chance of drift when routes change. | Introduce a single route manifest (e.g., `@shared/constants/routes.js`) and derive both NavBar items and lazy route registrations from that manifest. |
| Test state reset helpers | Multiple `setAnswers(Array(getQuestions(...)).fill(null))` calls inside `src/features/tests/pages/TestsPage.jsx` | Answer array initialization is repeated in several handlers (`handleRestart`, tab change, repeat attempt), which can cause inconsistencies if the logic changes. | Wrap in a helper function (e.g., `resetAnswers(valueKey)`) or have `useTestAttempts` expose a `resetAnswers` util to ensure length/initial state stays aligned with the current value. |
| Offline attempt synthesis | `useTestAttempts` offline fallback and the inline score calculation in `TestsPage` | Percent, correct count, and per-question calculations duplicate each other when showing results or synthesizing offline attempts. | Move scoring logic into a shared pure helper (e.g., `@features/tests/utils/scoreAttempt.js`) to guarantee consistent math in both online/offline flows. |

## Next Steps
1. Prioritize merging progress logic so that future schema changes (e.g., adding `milestones`) propagate correctly to both client and server.
2. Agree on a shared route manifest shape, then incrementally migrate Navbar and router configuration to consume it.
3. Schedule a small refactor sprint for the Tests feature to extract shared scoring/rendering helpers as part of the upcoming workflow enhancements.
