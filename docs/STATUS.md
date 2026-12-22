# Status

## UI/UX and three languages (2026-12-22, branch `feat/ui-i18n`, draft PR)

Done: EN/RU/KK interface and content; question bank on the server; certificate learning path.
UX problems found and fixed, ranked: (1) signed-in header overflowed around 1000 px;
(2) interface only partly translated; (3) certificate page showed no path; (4) tap targets and
8 px sideways scroll at 360 px; (5) form errors not next to fields, answer options without radio
semantics; (6) test badges wrapping badly; typing animation and no reduced-motion support.

Decisions: tests require sign-in; the right answers are shown only after passing; the browser-only
demo account no longer scores tests; certificate template unchanged.

Checks: full CI passed in WSL at b0696f9 (client 17, server 49). GitHub Actions did not start on the PR:
the account reports a billing problem or a spending limit.

Open: native-speaker check of the Kazakh; whether to limit retakes; LearningApps tasks cannot be
checked on the server.

## Current goal

Portfolio level: clean tree, fixed security bugs, tests, docs, CI. The work is on
`chore/portfolio`. The owner moves a clean copy to the private repository
`GredesCerber/adal-azamat`; CI runs there for the first time after the move.

## Audit (2026-12-22)

Baseline before changes: client 9 tests, server 32 tests passing, server ESLint failing.

Fixed, each with a test unless noted:

| Severity | Problem |
|---|---|
| critical | the client could mark tests as passed and get a certificate |
| high | public fallback JWT secret; the root `.env` was read after the secret was chosen |
| high | login rate limit reset by any `X-Forwarded-For` value |
| high | following the README, the database was created where the server does not look |
| medium | refused sign-up or sign-in silently created a browser-only account |
| medium | preview certificate looked like a real one |
| medium | e-mail addresses and progress in server logs |
| medium | nginx example stripped `/api`, so proxied API calls failed (no test) |
| low | task ids and `lastPath` unchecked; 500 on bad input; login revealed accounts; localhost CORS in production; debug endpoint; any HMAC algorithm accepted |
| low | `install:all` rewrote package manifests on Windows; a test outside the test script looped until it ran out of memory |

## Left open

See "Limitations" in the README. Possible next steps: serve correct answers only after
submission; a certificate number with a verification page; React Router 7.

## Before deploying over an existing database

Test results forged through the old `POST /api/progress` stay in the data and still earn a
certificate. Recompute `passedTestKeys` from stored attempts and drop task ids other than 1-5.
This changes live data and needs the owner's yes. Accounts that existed only in a browser
can no longer sign in while the server answers.

## Open questions for the owner

- Are the certificate template and the course texts yours to publish?

## Before making this public

This describes the new repository `GredesCerber/adal-azamat`, where commit e-mails are
already replaced by GitHub noreply addresses. Check that the following is absent from its
history, branches and pull requests:

| Path in history | Kind |
|---|---|
| `README.md`, `deploy/nginx.conf.example` (old versions) | IP address of a real server: replace the text, not the file |
| `server/prisma/prisma/dev.db` | database (no users) |
| `attempts.json`, `progress.json`, `server/server/data/db.json`, `tmp-auth-db/`, `tmp-progress-routes/`, `tmp-test-attempts/`, `tmp-test-progress/` | runtime and test data; only example addresses were found |
| two `*BIRTUTAS_TARBIE*.pdf` files in the root, `tmp/ru_pdf_text.txt` | programme documents, presumably third-party, and their extracted text |

Also: ask the co-authors before publishing, and check the licence of the certificate
template and the course texts. The old repository stays private.
