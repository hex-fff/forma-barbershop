# УПП 24/4-2

# FORMA Barbershop

## Цель проекта

Веб-приложение для онлайн-записи в барбершоп, управления визитами в личном кабинете клиента, ведения расписания и справочников в панели администратора, а также работы с дневными сменами в кабинете барбера.

## Что внутри

- `server/` — REST API на Node.js и TypeScript (`Express`, `Prisma` + SQLite `server/prisma/dev.db`, `zod`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, `tsx`). Реализует публичные эндпоинты каталога и расчёта свободных слотов, регистрацию и вход по JWT, бронирование и отмену визитов, публикацию отзывов, панель администратора (обзор, расписание, услуги, команда и графики) и кабинет барбера.
- `client/` — SPA на React 18 и TypeScript (`Vite`, `React Router DOM`, `Tailwind CSS`, `lucide-react`). Содержит главную страницу, пошаговую онлайн-запись (`/booking`), вход и регистрацию клиентов (`/login`, `/register`), личный кабинет клиента (`/profile`), вход персонала (`/staff/login`), панель администратора (`/admin`, `/admin/services`, `/admin/team`) и кабинет барбера (`/barber`).

## Требования

- Node.js (в среде разработки проверено на `v24.13.0`)
- npm (в среде разработки проверено на `11.6.2`)
- Все команды ниже приведены для **PowerShell (Windows)**.

## Запуск

Переменные окружения задаются в `server/.env` (шаблон — `server/.env.example`):

- `PORT=4000`
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET="change-me-in-production"`
- `SALON_TIMEZONE="Europe/Moscow"`

### Backend

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run db:generate
npm run db:push
npm run seed
npm run dev
```

Сервер запускается через `tsx watch src/index.ts` на `http://localhost:4000`. Схема БД применяется через `prisma db push` (отдельной папки миграций в `server/prisma/` нет).

### Frontend

В отдельном окне PowerShell:

```powershell
cd client
npm install
npm run dev
```

Клиент запускается через Vite на `http://localhost:5173`. Запросы на `/api` проксируются на `http://localhost:4000` (настроено в `client/vite.config.ts`).

### Совместный запуск из корня

Корневой `package.json` настроен на установку зависимостей и параллельный запуск через `concurrently`:

```powershell
npm run install:all
Copy-Item server/.env.example server/.env
npm --prefix server run db:generate
npm run db:push
npm run db:seed
npm run dev
```

## Адреса после запуска

| Что | Адрес |
| --- | --- |
| Главная страница | `http://localhost:5173/` |
| Мастер онлайн-записи | `http://localhost:5173/booking` |
| Вход и регистрация клиента | `http://localhost:5173/login`, `http://localhost:5173/register` |
| Личный кабинет клиента | `http://localhost:5173/profile` |
| Вход для сотрудников | `http://localhost:5173/staff/login` |
| Панель администратора (сетка записей) | `http://localhost:5173/admin` |
| Управление услугами (админ) | `http://localhost:5173/admin/services` |
| Управление командой и графиками (админ) | `http://localhost:5173/admin/team` |
| Кабинет барбера (смена на день) | `http://localhost:5173/barber` |
| Проверка состояния API (`GET`) | `http://localhost:4000/api/health` |
| Аутентификация (`POST /register`, `POST /login`, `GET /me`) | `http://localhost:4000/api/auth/*` |
| Публичные данные и слоты (`GET /services`, `/barbers`, `/barbers/:id`, `/gallery`, `/slots`, `/slots/days`) | `http://localhost:4000/api/*` |
| Записи клиентов (`POST /`, `GET /my`, `PATCH /:id/cancel`) | `http://localhost:4000/api/appointments/*` |
| Отзывы о завершённых визитах (`POST /`) | `http://localhost:4000/api/reviews` |
| API администратора (`/overview`, `/slots`, `/appointments`, `/services`, `/barbers`, `/barbers/:id/schedule`) | `http://localhost:4000/api/admin/*` |
| API барбера (`GET /appointments/today`, `PATCH /appointments/:id/status`) | `http://localhost:4000/api/barber/*` |

## Аутентификация и роли

В модели `User` используются три роли: `CLIENT`, `BARBER` и `ADMIN`. Пароли хэшируются с помощью `bcryptjs`.

- **Клиентский вход и регистрация (`/login`, `/register`):** работают через `POST /api/auth/login` и `POST /api/auth/register`. Телефоны приводятся к единому российскому формату `+7XXXXXXXXXX`. При самостоятельной регистрации всегда присваивается роль `CLIENT`. После входа пользователь перенаправляется в `/profile` (или в рабочий раздел согласно своей роли).
- **Вход персонала (`/staff/login`):** использует тот же `POST /api/auth/login`, но на клиенте блокирует вход под ролью `CLIENT`. Сотрудники с ролью `ADMIN` направляются в `/admin`, с ролью `BARBER` — в `/barber`.
- **Передача и проверка JWT:** при входе или регистрации сервер подписывает JWT (`JWT_SECRET`, срок действия `7d`). Клиент сохраняет токен в `localStorage` под ключом `forma_auth_token` и добавляет заголовок `Authorization: Bearer <token>` во все запросы.
- **Проверка прав на сервере:** `requireAuth` проверяет токен и наличие пользователя в БД; `requireRole` ограничивает доступ к `/api/admin/*` ролью `ADMIN`, а к `/api/barber/*` — ролью `BARBER` с активным профилем `Barber` (`isActive: true`). Для `POST /api/appointments` применяется `optionalAuth`, что позволяет записываться как авторизованным клиентам, так и гостям по имени и телефону.

Тестовые учётные записи, создаваемые `server/prisma/seed.ts`:

| Роль | Имя | Телефон | Пароль | Страница входа |
| --- | --- | --- | --- | --- |
| `ADMIN` | Алексей (Администратор) | `+79990000001` | `admin123` | `/staff/login` |
| `BARBER` | Дмитрий Соколов | `+79990000002` | `barber123` | `/staff/login` |
| `BARBER` | Артем Волков | `+79990000004` | `barber123` | `/staff/login` |
| `BARBER` | Максим Громов | `+79990000005` | `barber123` | `/staff/login` |
| `CLIENT` | Иван Петров | `+79990000003` | `client123` | `/login` |

## Основные модули

- **Расчёт свободных слотов и защита от двойной записи (`server/src/lib/slots.ts`, `server/src/routes/appointments.ts`):**
  - Текущая дата и время вычисляются в часовом поясе `SALON_TIMEZONE`.
  - Слоты формируются с шагом 30 минут в пределах рабочей смены `BarberSchedule` для активных мастеров, к которым привязаны все выбранные активные услуги (`BarberService`).
  - Исключаются пересечения с существующими записями со статусом, отличным от `CANCELLED`, а для текущей даты отсекаются окна ближе 15 минут от текущего времени.
  - При записи к любому мастеру (`barberId: null`) выбирается подходящий барбер с наименьшим количеством не отменённых записей на эту дату (при равенстве — с меньшим `id`).
  - Создание записи в `POST /api/appointments` и `POST /api/admin/appointments` выполняется внутри `prisma.$transaction`: перед записью в БД повторно вызывается `getAvailableSlots` с транзакционным клиентом `tx`, и при конфликте времени возвращается `409 Conflict`. Стоимость и длительность услуг на момент записи сохраняются в `AppointmentService` (`priceAtBooking`, `durationAtBooking`).

- **Отзывы и пересчёт рейтинга (`server/src/routes/reviews.ts`, `server/src/lib/domain.ts`, `server/src/routes/public.ts`):**
  - `POST /api/reviews` доступен только владельцу завершённого визита (`status === 'COMPLETED'`). Поле `appointmentId` уникально (`409` при повторной отправке), рейтинг валидируется как целое от 1 до 5, комментарий — от 3 до 1000 символов.
  - Рейтинг мастера вычисляется функцией `computeBarberRating` как среднее арифметическое оценок с округлением до 1 знака после запятой и возвращается в ответе на создание отзыва и в публичных эндпоинтах `/api/barbers` и `/api/barbers/:id`.

- **Управление расписанием, услугами и мастерами (`server/src/routes/admin.ts`):**
  - Записи: обзорная статистика (`GET /api/admin/overview`), фильтрация на день или неделю (`GET /api/admin/appointments`), поиск слотов с исключением текущей редактируемой записи (`excludeAppointmentId`), создание визита с автопривязкой клиента по номеру телефона (`POST /api/admin/appointments`) и редактирование полей/статусов (`PATCH /api/admin/appointments/:id`).
  - Услуги (`GET/POST/PATCH/DELETE /api/admin/services`): при удалении услуга без истории визитов удаляется физически, а при наличии записей скрывается из прайс-листа (`isActive: false`).
  - Команда и графики (`GET/POST/PATCH /api/admin/barbers`, `PUT /api/admin/barbers/:id/schedule`): создание мастера с опциональной учётной записью `BARBER` и графиком Пн–Пт `10:00–20:00` по умолчанию, управление привязкой услуг и обновление 7-дневного расписания (минимальная смена — 60 минут) с проверкой будущих подтверждённых записей, выходящих за обновлённые часы работы.

- **Смены барбера (`server/src/routes/barber.ts`):**
  - `GET /api/barber/appointments/today` возвращает данные смены на указанную дату (или текущий день), счётчики по статусам (`total`, `confirmed`, `completed`, `noShow`, `cancelled`) и список записей мастера.
  - `PATCH /api/barber/appointments/:id/status` позволяет барберу менять статус только своих записей между `CONFIRMED`, `COMPLETED` и `NO_SHOW`, запрещая изменение отменённых записей и снятие статуса `COMPLETED` при наличии отзыва.

## Проверки

Проверка типов TypeScript:

```powershell
npm --prefix server run typecheck
npm --prefix client run typecheck
```

Сборка проекта (из корня — сервер и клиент последовательно):

```powershell
npm run build
```

Отдельная сборка модулей:

```powershell
npm --prefix server run build
npm --prefix client run build
```
