# AdalAzamat

[English](README.md) · [Русский](README.ru.md)

![CI](https://github.com/GredesCerber/adal-azamat/actions/workflows/tests.yml/badge.svg)

Онлайн-курс «Адал азамат» о гражданских ценностях и честности: страницы о шести
ценностях, интерактивные задания, тест по каждой ценности, отслеживание прогресса и
PDF-сертификат в конце.

Интерфейс и материалы курса — на английском, русском и казахском (EN | RU | KK в шапке). При
первом визите язык берётся из браузера (если он не из этих трёх — английский), выбор
запоминается. Исходный текст русский; английский и казахский переводы **не проверены носителем
языка**. Встроенные упражнения LearningApps и официальный шаблон сертификата не переводятся.

![Демо: обзор курса, последний тест, получение сертификата](docs/demo/demo-ru.gif)

| Главная | Выбор теста | Результат теста |
|---|---|---|
| ![Главная](docs/screenshots/ru/home.png) | ![Тесты](docs/screenshots/ru/tests.png) | ![Результат](docs/screenshots/ru/test-result.png) |

Демо на других языках: [английский](docs/demo/demo-en.gif), [казахский](docs/demo/demo-kk.gif).
Все имена и результаты на снимках вымышленные.

## Возможности

- Регистрация и вход по email и паролю, при желании список разрешённых доменов
- Пять интерактивных заданий (упражнения LearningApps) и шесть тестов по 15 вопросов
- Прогресс хранится на сервере; история попыток с разбором каждого ответа (проваленная попытка
  показывает только балл; полный разбор с правильными ответами открывается после сдачи)
- PDF-сертификат после всех заданий и всех тестов на 80% и выше, а также
  предварительный вариант с пометкой «не действителен»

## Стек и устройство

- **Клиент** (`client/`): React 18, Vite 5, React Router 6, Tailwind CSS 3
- **Сервер** (`server/`): Node.js, Express 4, Prisma 6 и SQLite, JWT, bcrypt, pdf-lib
- **Тесты**: Vitest, Testing Library, Supertest

```
Браузер ── одностраничное приложение на React
   │  /api/*  (Authorization: Bearer <JWT>)
Express ── routes/{auth,progress,attempts}.js, certificate.js
   │
Prisma ── SQLite: User, Progress, Attempt
```

Банк вопросов остаётся на сервере: браузер получает вопросы без ответов и отправляет выбранные
варианты; тест отмечается пройденным только после проверенной попытки.

## Быстрый старт

Нужны Node.js 22 (см. `.nvmrc`; подойдёт и 20.19+) и npm.

Linux и macOS:

```bash
git clone https://github.com/GredesCerber/adal-azamat.git
cd adal-azamat
npm run install:all
cp .env.example .env
npm run server:prisma:generate
npm run server:prisma:push
npm run seed          # по желанию: демо-студент, см. server/seed-demo.js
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

Откройте <http://localhost:5210>. API слушает порт 4510.

## Настройка

Настройки сервера лежат в `.env` в корне проекта; каждая описана в `.env.example`.
Для боевого запуска важны две:

- `JWT_SECRET` — не меньше 32 случайных символов, иначе сервер не запустится
- `TRUST_PROXY=1`, если перед сервером стоит обратный прокси (например, nginx); тогда
  оставьте `HOST=127.0.0.1`, чтобы API нельзя было достать в обход прокси

## Тесты и проверки

```bash
npm test               # тесты клиента и сервера
npm run lint           # stylelint (CSS клиента) и ESLint (сервер)
npm run build          # сборка клиента
bash scripts/ci.sh     # чистая установка и всё перечисленное, как в CI
```

`scripts/record-demo.py` заново снимает скриншоты и GIF (Python Playwright, ffmpeg).

## Развёртывание

`npm run build` собирает клиент в `client/dist/`. `deploy/nginx.conf.example` раздаёт его и
проксирует `/api/` на сервер; `ecosystem.config.cjs` запускает процессы через pm2
(`npm run start:pm2`).

## Ограничения

- Сертификат не доказывает знания: о выполнении интерактивного задания (упражнения
  LearningApps) сообщает браузер, и сервер это проверить не может. Пересдачи не ограничены,
  поэтому ключ всё ещё можно подобрать по баллам, в пределах ограничения частоты запросов.
- У сертификата нет номера и страницы проверки, а имя на нём — то, что студент ввёл при
  регистрации.
- Токен входа действует 7 дней, хранится в `localStorage` и не отзывается. Нет
  восстановления пароля и подтверждения email.
- При регистрации видно, занят ли email.
- Ограничение частоты запросов хранится в памяти и рассчитано на один процесс.
- Если сервер недоступен, клиент переходит на демо-аккаунт внутри браузера; на сервер
  оттуда ничего не попадает.
- Интерактивным заданиям нужен доступ к learningapps.org.
- Кириллица в сертификате печатается, только если на сервере есть Arial или DejaVu Sans
  (`fonts-dejavu-core` на минимальном Linux) или положен `server/templates/DejaVuSans.ttf`.
- `npm audit` всё ещё сообщает об уязвимостях в React Router 6, в инструментах Prisma и в
  средствах разработки; их устранение требует крупных обновлений.

## Команда

По логинам GitHub, так, как это видно в истории git:

| Логин | Коммиты | Вклад |
|---|---|---|
| [GredesCerber](https://github.com/GredesCerber) | 61 | владелец проекта: приложение, сервер, сертификат, развёртывание |
| [Jumalinova](https://github.com/Jumalinova) | 10 | вопросы тестов, раздел интерактивных заданий, видео и цитата на главной, зелёная тема |
| [adekin06](https://github.com/adekin06) | 7 | страницы и описания ценностей, цвета кнопок |
| [Erkebulan-Akhmediya](https://github.com/Erkebulan-Akhmediya) | 2 | страницы проектов |

GitHub Copilot (агент) сделал 4 коммита (разделение на `client/` и `server/`). Число
коммитов — по истории до приведения репозитория в порядок, включая слияния.

## Лицензия

MIT, см. [LICENSE](LICENSE).
