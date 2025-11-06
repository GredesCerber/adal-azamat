# AdalAzamat

![CI](https://github.com/GredesCerber/AdalAzamat/actions/workflows/tests.yml/badge.svg)

Минимальная основа сайта онлайн-курса «AdalAzamat» на React + Vite + Tailwind CSS.

Включает:
- Регистрация и вход (email + пароль), ввод ФИО на регистрации
- Отслеживание прогресса по заданиям, кнопка «Продолжить с последнего места»
- Генерация сертификата (PDF) после выполнения всех заданий (с ФИО и email)
- Node/Express бэкенд (JWT, bcrypt, Prisma/SQLite) для серверного хранения пользователей/прогресса и выдачи PDF-сертификата

## Структура проекта

```
/
├── client/              # Frontend (React + Vite)
│   ├── src/             # Исходники React приложения
│   ├── public/          # Статические файлы
│   ├── dist/            # Production сборка (генерируется)
│   ├── package.json     # Зависимости клиента
│   └── vite.config.js   # Конфигурация Vite
├── server/              # Backend (Express + Prisma)
│   ├── prisma/          # Prisma схема и база данных
│   │   ├── schema.sqlite.prisma
│   │   └── dev.db       # SQLite база (генерируется)
│   ├── routes/          # API маршруты
│   ├── package.json     # Зависимости сервера
│   └── index.js         # Точка входа сервера
├── .env                 # Единый файл конфигурации
├── ecosystem.config.cjs # Конфигурация PM2
└── package.json         # Root-level скрипты
```

## Быстрый старт

### 1. Установка зависимостей

```bash
npm run install:all
```

Эта команда установит зависимости для root, client и server.

### 2. Конфигурация

Создайте файл `.env` в корне проекта (используйте `.env.example` как шаблон):

```env
# Frontend configuration
VITE_PORT=5210
VITE_API_URL="http://server.example.com/api"
VITE_PUBLIC_PATH="/"
VITE_API_PROXY_TARGET=http://127.0.0.1:4510

# Server configuration
PORT=4510
HOST=0.0.0.0
JWT_SECRET="<<<REPLACE_WITH_SECRET>>>"
DATABASE_URL="file:./prisma/dev.db"
NODE_ENV=production
TOTAL_TASKS=5
ALLOWED_DOMAINS=gmail.com,mail.ru
ALLOWED_ORIGINS="http://server.example.com:5210,http://server.example.com"
```

**ВАЖНО**: Замените `<<<REPLACE_WITH_SECRET>>>` на длинный случайный ключ!

### 3. Инициализация базы данных

```bash
npm run server:prisma:generate
npm run server:prisma:push
```

### 4. Разработка

Запуск клиента и сервера параллельно:

```bash
npm run dev:all
```

Или запускайте отдельно:
- Только клиент: `npm run dev`
- Только сервер: `npm --prefix server run dev`

## Production деплой

### Сборка

```bash
# Собрать frontend
npm run build

# Проверить, что database готова
npm run server:prisma:push
```

### Запуск с PM2

```bash
# Установить PM2 глобально (если еще не установлен)
npm install -g pm2 serve

# Запустить приложение
npm run start:pm2

# Проверить статус
pm2 status

# Просмотр логов
pm2 logs

# Перезапуск
pm2 restart all

# Остановка
pm2 stop all
```

### Автозапуск PM2 при загрузке системы

```bash
pm2 startup
# Выполните команду, которую выведет PM2
pm2 save
```

## Скрипты

### Root-level

- `npm run install:all` — установить все зависимости (root, client, server)
- `npm run build` — собрать клиент в `client/dist/`
- `npm run dev` — запуск dev-сервера клиента
- `npm run dev:all` — параллельный запуск клиента и API
- `npm test` — запуск всех тестов
- `npm run lint` — проверка кода
- `npm run server:prisma:generate` — генерация Prisma клиента
- `npm run server:prisma:push` — создание/обновление базы данных
- `npm run start:pm2` — запуск production с PM2

### Client (в директории /client)

- `npm run dev` — dev-сервер (Vite)
- `npm run build` — production сборка
- `npm run preview` — предпросмотр production сборки
- `npm run lint` — проверка CSS
- `npm test` — тесты клиента

### Server (в директории /server)

- `npm run start` — запуск API
- `npm run dev` — dev режим API
- `npm run prisma:generate` — генерация Prisma клиента
- `npm run prisma:push` — обновление БД
- `npm run db:migrate-json` — миграция из старых JSON файлов

## Проверка работоспособности

После деплоя проверьте:

```bash
# Проверка PM2 статуса
pm2 status

# Проверка портов
ss -ltnp | grep :4510
ss -ltnp | grep :5210

# Проверка API здоровья
curl -i http://127.0.0.1:4510/api/health

# Проверка фронтенда
curl -I http://localhost:5210/

# Проверка базы данных
ls -l server/prisma/dev.db
sqlite3 server/prisma/dev.db 'SELECT name FROM sqlite_master WHERE type="table" LIMIT 20;'
```

## API Endpoints

### Аутентификация
- `POST /api/auth/register` — регистрация `{ email, password, fullName }`
- `POST /api/auth/login` — вход `{ email, password }`
- `GET /api/me` — информация о пользователе

### Прогресс
- `GET /api/progress` — получить прогресс
- `POST /api/progress` — обновить прогресс `{ completedTaskIds, lastPath }`

### Тесты
- `GET /api/tests/meta` — метаданные тестов
- `POST /api/tests/attempts/:valueKey` — отправить попытку `{ answers: number[] }`
- `GET /api/tests/attempts/:valueKey` — получить попытки по ключу
- `GET /api/tests/stats` — статистика

### Сертификат
- `GET /api/certificate` — получить сертификат (PDF)
- `GET /api/certificate/preview` — превью сертификата

Все защищённые маршруты требуют заголовок `Authorization: Bearer <JWT>`.

## Стек технологий

- **Frontend**: React 18, Vite 5, React Router 6, Tailwind CSS 3
- **Backend**: Node.js, Express, Prisma, SQLite
- **Deployment**: PM2, serve

## Требования

- Node.js >= 20
- npm >= 9
- PM2 (для production)

## Безопасность

- Пароли хэшируются через bcryptjs
- JWT токены с экспирацией 7 дней
- Ограничение доменов email через `ALLOWED_DOMAINS`
- CORS защита через `ALLOWED_ORIGINS`
- Rate limiting на критичных эндпоинтах

**Рекомендации для production**:
- Используйте сильный `JWT_SECRET` (минимум 32 символа)
- Настройте строгий список `ALLOWED_ORIGINS`
- Используйте HTTPS
- Настройте внешний rate limiter (nginx/redis)
- Регулярно обновляйте зависимости

## Траблшутинг

### Порт занят
Измените порт в `.env`:
```env
VITE_PORT=5211
PORT=4511
```

### База данных не создаётся
Проверьте права доступа и убедитесь, что директория `server/prisma/` существует:
```bash
mkdir -p server/prisma
npm run server:prisma:push
```

### PM2 не запускается
Проверьте логи:
```bash
pm2 logs
```

Убедитесь, что `.env` файл существует и корректно заполнен.

### Frontend не может подключиться к API
В dev режиме убедитесь, что API запущен на порту 4510. В production проверьте, что `VITE_API_URL` указывает на правильный адрес API.

## Лицензия

MIT (см. `LICENSE`)

## Контрибуция

1. Создайте ветку: `git checkout -b feature/название`
2. Сделайте изменения и коммит: `git commit -m "feat: описание"`
3. Запушьте: `git push origin feature/название`
4. Откройте Pull Request
