# AdalAzamat

![CI](https://github.com/GredesCerber/AdalAzamat/actions/workflows/tests.yml/badge.svg)

Минимальная основа сайта онлайн-курса «AdalAzamat» на React + Vite + Tailwind CSS.

Включает:
- Регистрация и вход (email + пароль), ввод ФИО на регистрации
- Отслеживание прогресса по заданиям, кнопка «Продолжить с последнего места»
- Генерация сертификата (PDF) после выполнения всех заданий (с ФИО и email)
- Опциональный Node/Express бэкенд (JWT, bcrypt, Prisma/SQLite) для серверного хранения пользователей/прогресса и выдачи PDF-сертификата

Удалено при оптимизации (упрощение кода / снижение зависимостей):
- Система новостей и ключевых тезисов (news / keyTheses)
- Динамическая генерация фавиконок (скрипт + sharp) — теперь используются статические PNG/SVG
- Компоненты: LiteYouTube, ValueGallery, KeyTheses, KeywordNewsStrip

## Скрипты
- `npm run dev` — запуск в режиме разработки
- `npm run build` — сборка
- `npm run preview` — предпросмотр прод-сборки
- `npm run dev:all` — параллельный запуск API (порт 4510) + клиента (Vite, порт 5210) в режиме разработки. Это НЕ прод-сборка.
- `npm run preview:prod` — полная локальная проверка: сборка + предпросмотр
- `npm run analyze` — сборка с отчётом по бандлу (откроет stats в браузере)
- `npm test` — прогон юнит‑тестов (Vitest, без watch)
- `npm run test:ui` — интерактивный режим (watch)
- `npm run pretest:server` — принудительно пересоздаёт Prisma клиент (обычно не требуется)
 
Бэкенд (опционально):
- `npm run server:dev` — запустить локальный API (порт 4510)
- `npm run server:start` — старт API в прод-режиме
- `npm run dev:full` — то же, что `dev:all` (клиент + API вместе)

## Стек
- React 18
- Vite 5
- React Router 6
- Tailwind CSS 3
5. Продакшн-сборка: `npm run build` (артефакты появятся в `dist/`)

### Подготовка к продакшен-развёртыванию
- Выполните `npm run build`, чтобы собрать SPA в каталог `dist/`.
- Установите зависимости сервера: `npm run server:install` (на проде достаточно один раз, можно с `--omit=dev`).
- Настройте фронтенд-статик (Nginx, Caddy или другой сервер) на раздачу `dist/` и проксируйте `/api` на `http://127.0.0.1:4510`.
- Запускайте API в проде командой `npm run server:start` после задания переменных окружения (`PORT`, `JWT_SECRET`, `DATABASE_URL`, `VITE_API_URL` в клиентском `.env`).

`dev-server.js` при `npm run dev:all` следит, чтобы порт 5210 был свободен, и аккуратно перезапускает фронтенд + бэкенд при сбоях.
1. Установите зависимости: `npm install`
2. Разработка: `npm run dev`
3. Быстрый dev c API: `npm run dev:all`
4. Прод-предпросмотр: `npm run preview:prod`

### Анализ бандла (Windows PowerShell)
- `npm run analyze`

Будет создан отчёт `dist/stats.html` и автоматически открыт.

## Оптимизации
- Разделение кода по маршрутам (React.lazy + Suspense)
- Предзагрузка чанков по наведению в `Navbar` (prefetch)
- Настроено разделение vendor-бандлов (`vendor-react`, `vendor-router`)
- Предсжатие ассетов (gzip + brotli) при билде
- Улучшенные имена файлов для кэширования
- (Ранее был lazy YouTube компонент — удалён как неиспользуемый)
- Tailwind: добавлены брендовые цвета, корректные пути для purge
- Vite: выключен polyfill modulePreload, удалены console/debugger из прод-сборки, inline мелких ассетов
- Удалены client-side jsPDF fallback и pdfkit (только один путь генерации через сервер + шаблон)
- Лишние зависимости и дублирующие папки очищены

Результат сборки (пример): React-чанк ~138 kB (gzip ~44 kB), маршруты по 0.4–2.4 kB (gzip).

## Ассеты и иконки
- Логотип: `public/logo.svg`, фавикон: `public/favicon.svg`.
- PNG-иконки теперь статические (скрипт генерации и зависимость удалены). Для обновления — замените файлы в `public/`.
- Статические файлы кладите в `public/` и обращайтесь по пути `/имя-файла.ext`.

## Сертификат
- Страница: `/certificate` (доступна после входа)
- Генерация PDF теперь выполняется только на сервере (pdf-lib + шаблон). Клиентский jsPDF fallback удалён для упрощения.
 
## Бэкенд (опционально)
В проект добавлен минимальный сервер на Express: JWT-аутентификация, хэш паролей через bcrypt, хранение в SQLite через Prisma (`server/prisma/dev.db` по умолчанию), синхронизация прогресса и серверная выдача PDF-сертификата. Скрипт `server/migrate-json-to-sqlite.js` позволяет импортировать старые JSON-дампы из `server/data` (см. `server/README-MIGRATE-SQLITE.md`).

Запуск:
1) Установка зависимостей сервера (из корня проекта):
	- PowerShell: `npm --prefix server install`
2) Скопируйте `server/.env.example` → `server/.env` и при необходимости измените:
	- `PORT=4510`
	- `JWT_SECRET=случайный-длинный-ключ`
	- `TOTAL_TASKS=5`
	- `ALLOWED_DOMAINS=gmail.com,mail.ru`
	- `ALLOWED_ORIGINS=http://localhost:5210`
	- `NODE_ENV=development`
3) Запуск разработки сразу с бэкендом: `npm run dev:all`

Если API уже запущен на порту 4510, `dev:all` просто подключится к нему (скрипт проверяет занятость порта и не перезапускает процесс).

Vite в режиме разработки проксирует `/api` на `http://localhost:4510`.
Для продакшена укажите переменную окружения `VITE_API_URL` — тогда фронтенд будет ходить на ваш API.

API (основные):
- Auth:
	- `POST /api/auth/register` `{ email, password, firstName?, lastName?, patronymic?, fullName? }`
	- `POST /api/auth/login` `{ email, password }`
	- `GET /api/me`
	- Прогресс:
	- `GET /api/progress`
	- `POST /api/progress` `{ completedTaskIds, lastPath }`
- Тесты:
	- `GET /api/tests/meta` — список значений и количество вопросов
	- `POST /api/tests/attempts/:valueKey` `{ answers: number[] }` — все ответы обязательны
	- `GET /api/tests/attempts/:valueKey` — попытки по ценности
	- `GET /api/tests/attempts/:valueKey/:id` — конкретная попытка
	- `GET /api/tests/attempts` — все попытки пользователя сгруппированы по valueKey
	- `GET /api/tests/stats` — агрегированная статистика (bestPercent, lastPercent, attempts)
- Сертификат:
	- `GET /api/certificate` (PDF при выполненных заданиях)
	- `GET /api/certificate/preview` (PDF превью в любой момент)

Все защищённые маршруты требуют заголовок `Authorization: Bearer <JWT>`.

Безопасность:
- Пароли хэшируются (bcryptjs), JWT с экспирацией 7d.
- Ограничение доменов email (переменная `ALLOWED_DOMAINS`).
- Сообщения об ошибках аутентификации локализованы на русский (`Неверный формат email`, `Email уже зарегистрирован`, `Пользователь не найден`, `Неправильный пароль`).
- Валидация email/пароля, длины массива ответов, whitelist valueKey.
- Централизованный error handler + 404.
- Простая in-memory защита частоты (rate limit) для auth и attempts.
- Для продакшена: использовать внешний rate limiter/redis + ограничить CORS.
 - Переменная `ALLOWED_ORIGINS` управляет CORS-доступом (пусто = разрешить все). Ошибка CORS возвращается как 500 с текстом "CORS blocked" в dev.
 
## Безопасность (демо-режим)
- Пользователи и прогресс хранятся в `localStorage`, пароли хэшируются WebCrypto (SHA-256). Это демо без сервера, не для продакшена.
- Для реального запуска нужен бэкенд: БД пользователей, безопасные хэши (bcrypt/scrypt/argon2), токены/сессии, API прогресса, серверная генерация сертификатов.

### Security Notes / Ограничения демо
- "Demo" режим (без `VITE_API_URL`) НЕ предназначен для боевого использования: отсутствует защита от брут‑форса, нет серверной валидации имен, данные легко изменяемы пользователем в DevTools.
- Локальные пароли не совместимы с серверными (формат отличается: demo = SHA-256 + salt в localStorage, сервер = bcrypt). Переход на сервер не мигрирует локальные хэши.
- Глобальная обработка 401: при получении ответа 401 фронтенд очищает `adalazamat.session` и диспатчит событие `adalazamat:unauthorized` (можно подписаться и выполнить редирект на `/login`).
	```js
	window.addEventListener('adalazamat:unauthorized', () => {
		// window.location.href = '/login'
	})
	```
- Рекомендуется в продакшене: включить строгий список доменов `ALLOWED_DOMAINS`, ограничить `ALLOWED_ORIGINS`, добавить внешний rate limiter и хранить секреты вне репозитория.
- Attempt IDs теперь `nanoid(8)` (были инкрементные числа) — снижает предсказуемость.

## Траблшутинг
- Порт занят при `npm run dev`: добавьте `--port 5210` или закройте другой dev-сервер.
- Пустая страница при открытии `dist` из файловой системы: используйте `npm run preview` (нужен веб-сервер).

## О проекте
«AdalAzamat» — платформа для онлайн-курса по ценностному воспитанию с разделами: Главная, Ценности,
Интерактивные задания, Тесты, О проекте. Минималистичный дизайн: белый фон, синий/изумрудный акцент,
адаптивная верстка для телефона и ПК.

## Environment / Переменные окружения
| Переменная | Назначение | Пример |
|-----------|------------|--------|
| PORT | Порт API сервера | 4510 |
| JWT_SECRET | Подпись JWT | длинная_строка |
| TOTAL_TASKS | Кол-во задач для сертификата | 5 |
| ALLOWED_DOMAINS | Разрешённые домены email | gmail.com,mail.ru |
| ALLOWED_ORIGINS | CORS | http://localhost:5210 |
| VITE_API_URL | URL API в проде (если фронт отдельно) | https://api.example.com |
Если `VITE_API_URL` не задана — в dev используется прокси `/api` → `localhost:4510`.

## Требования
- Node.js >= 20 (ветка LTS 2024)
- npm >= 9

## Тесты
Юнит‑тесты покрывают критичную бизнес‑логику:

- `server/__tests__/attemptsStore.test.mjs` — добавление и извлечение попыток тестов (инкремент id, расчёт результата)
- `server/__tests__/progressStore.test.mjs` — мердж прогресса без дубликатов, обновление `lastPath`
- `src/__tests__/api.test.js` — обёртка `api`: установка заголовка Authorization, обработка ошибок и незапакованного текста

Запуск:

```
npm test
```

Для режима наблюдения:

```
npm run test:ui
```

Серверные тесты (`npm run test:server`) автоматически вызывают `npm run pretest:server`, чтобы перед прогоном обновить Prisma клиент. При CI или ручном запуске отдельной подсистемы достаточно выполнить одну команду `npm run test:server`.

### Быстрый чеклист деплоя (pm2 + nginx)
- **Env**: заполните `.env` и `server/.env` (см. примеры рядом) перед билдом/запуском.
- **Сборка**: `npm install`, `npm run server:install`, `npm run build`, затем при необходимости `cp -r dist server/public`.
- **pm2**: `pm2 start ecosystem.config.cjs --env production`, затем `pm2 save` и `pm2 startup`.
- **Nginx**: используйте шаблон `deploy/nginx.conf.example`, замените `server_name` и `root`, активируйте и выполните `nginx -t && systemctl reload nginx`.
- **Проверка**: `curl http://127.0.0.1:4510/health`, `pm2 logs adal-api`, `curl http://your-domain/api/tests/meta`.

Расширение покрытия: можно добавить тесты компонентов (`AttemptReview`, `QuestionBlock`) через `@testing-library/react`.

### Очистка временных директорий
Временные каталоги (`tmp-*`, служебные директории для тестов) и содержимое `tmp/` автоматически удаляются после прогона тестов.

Скрипты:
```
npm run clean:tmp       # удалить временные каталоги
npm run clean:tmp:dry   # показать что будет удалено (DRY_RUN)
```

Переменные окружения:
| Переменная | Значение | Поведение |
|------------|----------|-----------|
| DRY_RUN | true | Только лог, без удаления |
| KEEP_LOGS | true | Сохраняет *.log файлы внутри `tmp/` |

Автоматически вызывается через `posttest` хук (см. `package.json`).

### Автоматический прогон в CI
Каждый push / pull request в ветку `main` запускает GitHub Actions workflow (`.github/workflows/tests.yml`). Если тесты падают — Pull Request помечается красным, мердж блокируется до исправления.

## Лицензия
Проект распространяется по лицензии MIT (см. `LICENSE`).

## Совместная разработка
- Создайте ветку: `feature/имя-задачи`
- Делайте коммиты с понятными сообщениями: `feat: ...`, `fix: ...`
- Пушьте ветку и открывайте Pull Request в `main` для ревью

### Через VS Code (Source Control)
1) Получить обновления: откройте панель Source Control → меню `…` → `Fetch`/`Pull`.
2) Переключиться на ветку: клик по названию ветки (внизу слева) → выбрать ветку.
3) Коммит: проиндексировать изменения (Stage), написать сообщение и нажать Commit.
4) Push: кнопка `Synchronize Changes` или `…` → `Push`.
5) PR: установите расширение "GitHub Pull Requests and Issues" → Create Pull Request.

