# AdalAzamat

Online course on civic values and integrity: React/Vite client (`client/`), Express +
Prisma/SQLite API (`server/`), JWT sign-in, tests, progress, PDF certificate.
Read `docs/STATUS.md` for the current state.

## Run and test

- Node 22 (`.nvmrc`). Install: `npm run install:all`; copy `.env.example` to `.env`.
- Database: `npm run server:prisma:generate`, `npm run server:prisma:push`, `npm run seed`.
- Dev: `npm run dev:all` (client 5210, API 4510).
- Checks: `npm run lint`, `npm test`, `npm run build`; all with a clean install: `bash scripts/ci.sh`.

## Conventions

- UI text is Russian (partly Kazakh); code, commits and docs are English, `README.ru.md` aside.
- Conventional Commits. A bug fix comes with a regression test.
- The server decides what is passed: never accept test results or certificate state from the client.
- `server/__tests__/security.test.mjs` starts the real server; keep new security checks there.
- Question text is in `client/src/data/questions.js`, the answer key also in `server/questions.js`:
  change both.
- Do not use `npm --prefix <dir> install` (on Windows it adds `file:..` to that package).

## Needs the owner's yes

Deployments, contacting a server, changing repository visibility, merging into `main`,
rewriting history, licence changes. Never commit databases, runtime data or `.env` files.
