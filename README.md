# BAYMA AI Studio (Next.js + TypeScript)

Конструктор сайтов через ИИ. Порт MVP из `studio/` (чистый Node HTTP-сервер) на
**Next.js (App Router) + TypeScript**, организованный в **NestJS-стиле**: бизнес-логика
разнесена по feature-модулям с сервис-классами и DTO, контроллеры (route-хендлеры)
тонкие и только делегируют в сервисы, провайдеры собираются в одном composition root.

## Архитектура

```
app/                              КОНТРОЛЛЕРЫ (тонкие route-хендлеры, только HTTP)
  route.ts                        GET  /                 → отдаёт UI (ui-index.html)
  uploads/[name]/route.ts         GET  /uploads/:name    → uploads.read()
  api/
    generate/route.ts             POST /api/generate     → generation.generate()
    upload/route.ts               POST /api/upload       → uploads.saveDataUrl()
    register|login|logout|me      аккаунты               → auth.*
    projects/route.ts             GET  /api/projects     → projects.list()
    project/save|load|delete                             → projects.*
    unlock/route.ts               POST /api/unlock       → codes.unlock()
    deploy/route.ts               POST /api/deploy       → netlify.publish()

src/server/                       БЭКЕНД (NestJS-стиль, импортируется как @server/*)
  container.ts                    composition root: сборка всех провайдеров (DI вручную)
  config/constants.ts             MODEL, FREE_GENS, PAID_GENS
  common/
    types.ts                      доменные типы (User, Project, ChatMessage, …)
    storage.service.ts            низкоуровневое файловое хранилище (репозиторий)
    http.ts                       json(), readJson(), getBearerToken(), handle()
    http-error.ts                 HttpError (аналог NestJS HttpException)
  auth/        auth.service.ts        dto.ts
  users/       users.service.ts
  projects/    projects.service.ts    dto.ts
  uploads/     uploads.service.ts
  codes/       codes.service.ts
  generation/  generation.service.ts  claude.service.ts  passport.service.ts
               templates.ts           dto.ts
  deploy/      netlify.service.ts

templates/digital-passport.html   фиксированный шаблон ниши «Паспорт»
ui-index.html                     фронтенд (тот же, что был в studio/public/index.html)
```

Слои: **controller** (`app/**/route.ts`) → **service** (`src/server/**`) → **storage**
(`common/storage.service.ts`). Сервисы получают зависимости через конструктор; их
единственные экземпляры создаются и связываются в `src/server/container.ts` —
это ручной аналог DI-контейнера NestJS. Ошибки бизнес-логики бросаются как
`HttpError(status, body)` и превращаются в ответ обёрткой `handle()`.

Рантайм-данные (`projects/`, `uploads/`, `users.json`, `codes.json`) лежат в корне и
не попадают в git.

## Запуск

```bash
npm install
# .env.local (уже скопирован из studio/.env, если был):
#   ANTHROPIC_API_KEY=sk-ant-...
#   NETLIFY_TOKEN=...        (опционально, для публикации)
npm run dev            # http://localhost:3000
```

Прод:

```bash
npm run build
npm run start
```

Проверка типов без сборки: `npx tsc --noEmit`.

## Что сохранено при переносе

- Все 12 эндпоинтов и их HTTP-контракт идентичны оригиналу — старый UI работает без правок.
- `/api/generate` по-прежнему собирает HTML из SSE-потока **на сервере** и отдаёт
  готовый `{ html, remaining }`.
- Пути к данным считаются от `process.cwd()`; переменные окружения грузит сам Next из `.env.local`.
