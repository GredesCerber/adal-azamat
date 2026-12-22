# AdalAzamat

[English](README.md) · [Русский](README.ru.md)

![CI](https://github.com/GredesCerber/adal-azamat/actions/workflows/tests.yml/badge.svg)

An online course about civic values and academic integrity ("Адал азамат", Kazakhstan):
pages about six values, interactive tasks, a test for each value, progress tracking and a
PDF certificate at the end.

The interface and the course content are in English, Russian and Kazakh (EN | RU | KK in the
header). The first visit follows the browser language (English if it is none of the three) and
the choice is remembered. Russian is the source text; the English and Kazakh translations have
**not been checked by a native speaker**. The embedded LearningApps exercises and the official
certificate template are not translated.

![Demo: browsing the course, passing the last test, downloading the certificate](docs/demo/demo-en.gif)

| Home | Choosing a test | Test result |
|---|---|---|
| ![Home page](docs/screenshots/en/home.png) | ![Tests](docs/screenshots/en/tests.png) | ![Result](docs/screenshots/en/test-result.png) |

Demos in other languages: [Russian](docs/demo/demo-ru.gif), [Kazakh](docs/demo/demo-kk.gif).
All names and results in the pictures are made up.

## Features

- Registration and sign-in (e-mail and password), optional e-mail domain allow-list
- Five interactive tasks (embedded LearningApps exercises) and six tests of 15 questions
- Progress kept on the server; attempt history with a review of every answer (a failed attempt shows
  only the score; the full review with the right answers opens after a pass)
- A PDF certificate once all tasks are done and all tests are passed with 80% or more,
  plus a preview stamped as not valid

## Stack and architecture

- **Client** (`client/`): React 18, Vite 5, React Router 6, Tailwind CSS 3
- **Server** (`server/`): Node.js, Express 4, Prisma 6 with SQLite, JWT, bcrypt, pdf-lib
- **Tests**: Vitest, Testing Library, Supertest

```
Browser ── React single-page app
   │  /api/*  (Authorization: Bearer <JWT>)
Express ── routes/{auth,progress,attempts}.js, certificate.js
   │
Prisma ── SQLite: User, Progress, Attempt
```

The question bank stays on the server: the browser gets the questions without the answers,
sends the chosen options, and only a scored attempt marks a test as passed.

## Quick start

Requirements: Node.js 22 (see `.nvmrc`; 20.19+ works) and npm.

Linux and macOS:

```bash
git clone https://github.com/GredesCerber/adal-azamat.git
cd adal-azamat
npm run install:all
cp .env.example .env
npm run server:prisma:generate
npm run server:prisma:push
npm run seed          # optional: a demo student, see server/seed-demo.js
npm run dev:all
```

Windows (PowerShell):

```powershell
git clone https://github.com/GredesCerber/adal-azamat.git
cd adal-azamat
npm run install:all
Copy-Item .env.example .env
npm run server:prisma:generate
npm run server:prisma:push
npm run seed
npm run dev:all
```

Open <http://localhost:5210>. The API listens on port 4510.

## Configuration

Server settings live in `.env` in the project root; `.env.example` describes each one.
The two that matter in production:

- `JWT_SECRET`: at least 32 random characters, or the server does not start
- `TRUST_PROXY=1` when a reverse proxy (such as nginx) is in front; keep `HOST=127.0.0.1`
  then, so nobody can reach the API around the proxy

## Tests and checks

```bash
npm test               # client and server tests
npm run lint           # stylelint (client CSS) and ESLint (server)
npm run build          # production build of the client
bash scripts/ci.sh     # clean install and all of the above, as CI does
```

`scripts/record-demo.py` re-records the screenshots and the GIF (Python Playwright, ffmpeg).

## Production

`npm run build` writes the client to `client/dist/`. `deploy/nginx.conf.example` serves it
and proxies `/api/` to the server; `ecosystem.config.cjs` runs the processes with pm2
(`npm run start:pm2`).

## API

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me` | account |
| `GET /api/progress`, `POST /api/progress` `{completedTaskIds, lastPath}` | progress |
| `GET /api/tests/questions/:valueKey` | questions without answers |
| `POST /api/tests/attempts/:valueKey` `{answers}` | submit a test |
| `GET /api/tests/attempts[/:valueKey[/:id]]`, `GET /api/tests/stats`, `GET /api/tests/meta` | results |
| `GET /api/certificate`, `GET /api/certificate/preview` | PDF |

## Limitations

- A certificate is not proof of knowledge. Completion of an interactive task (a LearningApps
  exercise) is reported by the browser and cannot be checked by the server. Tests can be retaken
  without limit, so the key can still be probed score by score, within the rate limit.
- The certificate has no number or verification page, and the name on it is whatever the
  student typed at registration.
- Sign-in tokens last 7 days, are kept in `localStorage` and cannot be revoked. There is no
  password reset and no e-mail confirmation.
- Registration tells whether an e-mail is already taken.
- The rate limit is kept in memory, so it covers a single server process.
- When the server is unreachable the client falls back to a browser-only demo account;
  nothing done there reaches the server.
- The interactive tasks need access to learningapps.org.
- The certificate prints Cyrillic only if the host has Arial or DejaVu Sans
  (`fonts-dejavu-core` on a minimal Linux), or you add `server/templates/DejaVuSans.ttf`.
- `npm audit` still reports advisories in React Router 6, in Prisma's command-line tooling
  and in the development tools; clearing them needs major upgrades.

## Team

By GitHub login, as the git history shows it:

| Login | Commits | Contribution |
|---|---|---|
| [GredesCerber](https://github.com/GredesCerber) | 61 | project owner: application, server, certificate, deployment |
| [Jumalinova](https://github.com/Jumalinova) | 10 | test questions, interactive tasks section, home page video and quote, green theme |
| [adekin06](https://github.com/adekin06) | 7 | value pages and descriptions, button colours |
| [Erkebulan-Akhmediya](https://github.com/Erkebulan-Akhmediya) | 2 | projects and project detail pages |

The GitHub Copilot coding agent made 4 commits (the split into `client/` and `server/`).
Commit counts are for the history up to the portfolio clean-up and include merges.

## License

MIT, see [LICENSE](LICENSE).
