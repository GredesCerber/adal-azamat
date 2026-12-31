# Status

The project is finished: nothing is planned, only new breakage gets fixed.

## Waiting for the owner

- Kazakh texts: a check by a native speaker.
- Tests: whether to limit retakes. They are unlimited, so the key can still be probed by changing one answer per
  attempt.
- Certificate: whether it gets a number and a verification page.
- Before a deployment over an existing database: see the last section.

What is limited on purpose is under "Limitations" in the README.

## Tasks before the session is confirmed, and the page after sign-in (2027-01-01)

- A task done after a reload, before the server has confirmed the saved session, is kept in the open page and saved
  once that student is confirmed or signs in again. For another student it is dropped. The same holds for a task
  whose save was refused because the session had ended. Closing the page before that still loses the task.
- While the server is unreachable, a tab goes on asking also when the same student has signed in again in another tab.
- After sign-in the last path is used only if no other student was signed in or waiting to be confirmed; otherwise
  the home page opens. Who signs in on `/certificate` stays there.

Checks run on Linux with Node 22: `npm run lint`, `npm test`, `npm run build`. Not checked in a real browser.

## Shared computers and the sign-in limit (2026-12-31, merged in #10)

- Progress belongs to one student: it starts empty when another student signs in, also without signing out first.
  A failed load is repeated with a growing delay. Tasks done before the load are saved at once, without the last
  path; the server adds them to the saved ones. While the server is unreachable they are only in the open page.
- Progress, test attempts and certificates are requested only while the saved session belongs to the student on
  the page. Tabs share one session, so a tab signs out when another tab ends it or another student signs in there,
  and signs in again when the same student returns.
- New: a limit of 30 failed sign-ins in five minutes per address. Once it is reached, right passwords from that
  address wait too, up to five minutes. Right passwords do not use it up, also when the page was closed before the
  answer. Behind a proxy `TRUST_PROXY` must be set, or all visitors share this limit. Unchanged: ten wrong
  passwords a minute per account and address, 120 sign-ups and sign-ins a minute per address.

Checks run on Linux with Node 22: `npm run lint`, `npm test`, `npm run build`. Not checked in a real browser.

## Second round of fixes (2026-12-31, merged in #9)

- #3: the plain certificate page, used when the template cannot be filled in, also shrinks a long name to fit.
- #7: pm2 starts only the API. `adal-web` served the client without the `/api` proxy, so with the default build
  sign-in could not work on its port; nginx serves the built client. A host that already runs it keeps it until
  `pm2 delete adal-web && pm2 save`; first check that its proxy does not point to that port.
- The other points of both issues were fixed in the first round, below.

Checks run on Linux with Node 22: `npm run lint`, `npm test`, `npm run build`. Not checked in a real browser.

## Fixes from the review of 31 December (2026-12-31, merged in #8)

- #3: the name and the status line of the certificate are centred. The status line did not touch the
  gold rule: the template's page box starts at y = 8.58, so it is printed 2.5 pt below the rule.
  Names of more than about 42 letters shrink to the length of the rule, long e-mails to the edge of the page.
- #4: ten wrong passwords a minute per account and address; 120 sign-ups and sign-ins a minute per address.
- #5: only 401 and 404 end a saved session; after another failure the profile request is repeated.
  A late 401 for an earlier token does not touch the session of a student who signed in since.
- #6: sign-up and sign-in during an outage ask to try again later; no browser-only account is created.
- The browser keeps only the session. An account left there by an earlier version is removed on the next
  visit, and that student signs up on the server. Tasks done in such an account never reached the server;
  the progress record of the first versions (`adalazamat.progress`) stays in the browser, unused.
- #7: growing delay after a failed progress save, no repeat after a 401 or once another student has signed in;
  progress updates run one at a time, in one queue for all students (a queue per student was tried: with a locked
  database the waiting updates took every connection and sign-in waited too); options shown
  rotated by the question number; no live region around the page.

Checks run on Linux with Node 22: `npm run lint`, `npm test`, `npm run build`. Not checked in a real browser.
The screenshots and GIFs were not recorded again, so they show the options in the old order.

## UI/UX and three languages (2026-12-22)

Done: EN/RU/KK interface and content; question bank on the server; certificate learning path.
UX problems found and fixed, ranked: (1) signed-in header overflowed around 1000 px;
(2) interface only partly translated; (3) certificate page showed no path; (4) tap targets and
8 px sideways scroll at 360 px; (5) form errors not next to fields, answer options without radio
semantics; (6) test badges wrapping badly; typing animation and no reduced-motion support.

Decisions: tests require sign-in; a failed attempt shows only the score, the review opens after passing; the browser-only
demo account no longer scores tests; certificate template unchanged.

Checks: GitHub Actions runs `scripts/ci.sh` on pull requests and on `main`.

Scoring changed for six questions, where the earlier server key was wrong (from 0: unity 9, 10,
12, 13; creation 6, 9). Old attempts keep their old scores; their review shows the option from the
current bank.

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

## Before deploying over an existing database

Test results forged through the old `POST /api/progress` stay in the data and still earn a
certificate. Recompute `passedTestKeys` from stored attempts and drop task ids other than 1-5.
This changes live data and needs the owner's yes. Accounts that existed only in a browser
can no longer sign in while the server answers.
