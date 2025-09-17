# Lead Handler

Эта тулза нужна для того чтобы принимать лида с кейтаро или другого фронтенда, выполнять операции с данными лида и отправлять данные в CRM.

В этом обработчике присутсвует небольшая система логирования об ответах, запросах и прочих событиях.
Доступно отображение логов по `....`. Пароль от дашбоарда в .env.local файле.

## Работает так:

1. На ендпоинт /registration приходят данные (описаны в `src/lead.dto.ts`)
2. На основании данных создается лид внутри данного обработчика (метод `createLead` в `src/app.service.ts`)
   1. Если лид пришел с данными для фб (fb_token и pixel) - отправляем конверсию в фб
   2. Отправляем в бот в тг уведомление о новом лиде
   3. Отправляем данные в CRM и возвращаем ответ (чаще всего автологин)

## Разработка и деплой

При деплое необходимо делать бекап базы данных логов с помощью файла `backup.sh`. Востановить бекап можно с помощью файла `restore.sh`. Все файлы лежат в корне проекта.

### На сервере

```bash
00. git remote set-url origin https://....../lead-handler.git
0. git pull origin master
1. ./backup.sh
2. docker compose down -v (v if needed)
3. docker compose up --build -d
```

### Локально

```bash
1. docker compose -f docker-compose.dev.yml up --build -d
```

## Рефакторинг

Мета: поліпшити структуру коду, надійність і безпеку без зміни бізнес-поведінки. Працюйте невеликими, перевіреними комітами та оновлюйте документацію за потреби.

- Головне

  - Замініть власний SHA-256 в `AppService` на Node `crypto` за допомогою невеликого `HashingService`.
  - Введіть `ConfigModule` і схему перевірки (наприклад, Joi). Припиніть читати `process.env` безпосередньо в сервісах; замість цього вставте `ConfigService`.
  - Увімкніть глобальну валідацію: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` в `main.ts`.
  - Уніфікуйте рівень серйозності логів: виберіть малі або великі літери для бекенду та фронтенду; відповідно адаптуйте рендеринг інтерфейсу користувача.

- Модуляризація

  - Розділіть `AppService` на спеціалізовані сервіси та модулі:
  - `LeadsService`: координує створення лідів та викликає інтеграції.
  - `FacebookService`, `RobotnikService`, `ElnopyService`, `AlterService` всередині `IntegrationsModule`.
  - `TelegramService` всередині `NotificationsModule`.
  - Зберегти `AppController` тонким; розглянути можливість використання `AdminController` для кінцевих точок адміністратора.

- База даних

  - Очищення схеми Prisma:
    - Видалити дублікат `Lead.fullphone` (використовувати `fullPhone`).
    - Перетворити `Logs.severity` на перелік або стандартизувати до єдиного регістру; додати індекси до `timestamp`, `leadId`, `severity`, `context`.
    - Виправити зв'язок `Logs` з `Lead` (немає `Lead[]` на `Logs`).

- Замініть `NEXT_PUBLIC_PASSWORD` + `localStorage` на автентифіковані запити (наприклад, Basic Auth, проксі-сервер або простий JWT-потік) для `/api/logs`.

  - Переконайтеся, що відображення рівня серйозності не залежить від регістру або відповідає переліку бекенду.

- DevOps (бажано)
  - Узгодьте іменування середовищ: бекенд використовує `PORT`; наступна програма використовує `NEXT_PUBLIC_LOGS_URL`. Видаліть невикористані змінні `REACT_APP_*` у compose.
  - Існує `compose.dev.yaml`. Він призначений для локальної розробки.

## Refactoring

Goal: Improve code structure, reliability, and security without changing business behavior. Work in small, reviewable commits and update docs where needed.

- Core

  - Replace custom SHA-256 in `AppService` with Node `crypto` via a small `HashingService`.
  - Introduce `ConfigModule` and a validation schema (e.g., Joi). Stop reading `process.env` directly in services; inject `ConfigService` instead.
  - Enable global validation: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` in `main.ts`.
  - Unify logging severity: pick lowercase or uppercase across backend and frontend; adapt the UI rendering accordingly.

- Modularization

  - Split `AppService` into focused services and modules:
    - `LeadsService`: orchestrates lead creation and calls integrations.
    - `FacebookService`, `RobotnikService`, `ElnopyService`, `AlterService` inside an `IntegrationsModule`.
    - `TelegramService` inside a `NotificationsModule`.
  - Keep `AppController` thin; consider an `AdminController` for admin endpoints.

- Database

  - Prisma schema cleanup:
    - Remove duplicate `Lead.fullphone` (use `fullPhone`).
    - Convert `Logs.severity` to enum or standardize to a single casing; add indexes on `timestamp`, `leadId`, `severity`, `context`.
    - Fix `Logs` relation to `Lead` (no `Lead[]` on `Logs`).
  - Provide a migration and, if needed, a data backfill script.

- Frontend
  - Replace `NEXT_PUBLIC_PASSWORD` + `localStorage` with authenticated requests (e.g., Basic Auth proxied by server or a simple JWT flow) for `/api/logs`.
  - Ensure severity display is casing-agnostic or mapped to the backend enum.

### Logs dashboard auth and proxy

The Next app exposes a server route that proxies to the backend logs API and enforces Basic Auth:

- Route: `/api/logs` (proxies to backend `/api/logs` with query params)
- Auth: HTTP Basic, validated on the server

Set these env vars for the Next app (e.g., in `frontend/.env.local`):

```
LOGS_BACKEND_URL=http://localhost:4001
LOGS_BASIC_USER=admin
LOGS_BASIC_PASS=changeme

# Client-provided credentials to build the Authorization header
NEXT_PUBLIC_LOGS_USER=admin
NEXT_PUBLIC_LOGS_PASS=changeme
```

Notes:

- The UI no longer asks for a password or stores it in `localStorage`.
- The server checks `LOGS_BASIC_USER`/`LOGS_BASIC_PASS` before proxying to the backend.
- Update values as needed in production; consider stronger auth later (JWT, session).

- DevOps (nice to have)
  - Align env naming: backend uses `PORT`; Next app uses `NEXT_PUBLIC_LOGS_URL`. Remove unused `REACT_APP_*` vars in compose.
  - There is `compose.dev.yaml`. It is for local development.

---

## Technology Stack

- **Backend Framework**: NestJS (v10.0.0)
- **Language**: TypeScript (v5.1.3)
- **Database ORM**: Prisma (v6.5.0)
- **HTTP Client**: Axios (v1.8.3)
- **Validation**: class-validator (v0.14.1), class-transformer (v0.5.1)
- **Testing Framework**: Jest (v29.5.0)
- **Package Manager**: npm

## Project Structure

The application follows the standard NestJS modular architecture:

- `/src` - Source code directory
  - `app.controller.ts` - Main application controller
  - `app.service.ts` - Main application service with lead processing logic
  - `lead.dto.ts` - Data Transfer Objects for lead handling
  - `/logs` - Logging service module
  - `/prisma` - Prisma service for database operations

## API Documentation

### Endpoints

#### POST /registration

**URL**: `....`  
**Purpose**: Processes lead registration data  
**Controller**: `AppController.register()`  
**DTO**: `CreateLeadDto`  
**Returns**: String response with processing result

#### POST /telegram/webhook

**URL**: `....telegram/webhook`  
**Purpose**: Handles Telegram bot webhook events  
**Controller**: `AppController.handleTelegramWebhook()`  
**Supported Commands**:

- `/subscribe` - Subscribes a user to notifications
- `/unsubscribe` - Removes a user from notification list
  **Returns**: JSON with success status and message

## Deployment Configuration

### Server Details

- **Domain**: ...
- **Port**: 4000
- **Management**: FastPanel

### Nginx Configuration

The application is deployed behind an Nginx reverse proxy with the following configuration:

```nginx
location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
}

location /registration {
        proxy_pass http://localhost:4000/registration;
        include /etc/nginx/proxy_params;
}

# Handle the telegram webhook specifically
location /telegram/webhook {
    proxy_pass http://localhost:4000/telegram/webhook;
    include /etc/nginx/proxy_params;
}
```

### Important Notes

- The root URL (`/`) is configured to route log's dashboard
- Telegram webhooks must be directed to `/telegram/webhook` path
- The `/registration` endpoint is used for lead registration

## Services

### AppService

The main service responsible for processing lead data and integration with external systems.

#### Key Features

- **Lead Processing**: Creates and stores leads with associated metadata
- **Facebook Conversion API Integration**: Formats and hashes data according to Facebook requirements
- **Telegram Notification System**: Manages bot subscribers and sends notifications

#### Methods

##### `createLead(createLeadDto: CreateLeadDto): Promise<string>`

Processes a new lead from submitted form data. This method:

- Validates incoming data
- Generates unique identifiers
- Stores data in the database
- Hashes sensitive information for Facebook CAPI compatibility
- Returns a confirmation response

##### `sendDataToFacebook(eventName: string, leadData: Record<string, any>, fbToken: string, fbPixel: string): Promise<Record<string, any> | null>`

Sends lead conversion events to Facebook's Conversion API (CAPI) for tracking and marketing purposes. This method:

- Validates Facebook credentials (token and pixel)
- Formats data according to Facebook CAPI requirements
- Implements a resilient retry mechanism with exponential backoff
- Handles different types of errors (client vs server errors)
- Provides comprehensive logging for monitoring and debugging
- Supports various Facebook standard events (Lead, Purchase, etc.)

**Parameters:**

- `eventName`: The Facebook conversion event name (e.g., 'Lead')
- `leadData`: Object containing lead information with nested FBData and ConversionEvent objects
- `fbToken`: Facebook API access token
- `fbPixel`: Facebook Pixel ID

**Returns:**

- Facebook API response if successful
- `null` if Facebook credentials are missing
- Throws an error after all retry attempts fail

**Error Handling:**

- Retry mechanism with exponential backoff (1s, 2s, 4s between retries)
- Maximum 3 retry attempts for transient errors
- Immediate failure for client errors (except rate limiting - 429)

**Security & Compliance:**

- Works with pre-hashed personal information for GDPR compliance
- Uses HTTPS for secure API communication

##### `addTelegramSubscriber(chatId: string, name: string)`

Adds a Telegram user to the notification list when they use the `/subscribe` command.

##### `removeTelegramSubscriber(chatId: string)`

Removes a Telegram user from notifications when they use the `/unsubscribe` command.

### PrismaService

Database access layer that provides type-safe database operations through Prisma ORM.

### LogsService

A comprehensive logging service that persists application logs to the database, providing structured and consistent logging across the application.

#### Key Features

- **Database-Backed Logging**: All logs are stored in the database for persistence and querying
- **Contextual Logging**: Associates logs with specific leads and contexts for easier debugging
- **Severity Levels**: Supports multiple log severity levels (DEBUG, INFO, WARNING, ERROR, CRITICAL)
- **Rich Metadata**: Allows attaching additional metadata to log entries for detailed troubleshooting

#### Methods

##### `createLog(createLogDto: CreateLogDto)`

The core logging method that creates a new log entry in the database.

**Parameters:**

- `createLogDto`: Contains all log details including message, severity, leadId, and metadata

##### `debug(message: string, leadId: number, metadata?: Partial<CreateLogDto>)`

Creates a DEBUG level log entry for detailed debugging information.

**Parameters:**

- `message`: The log message
- `leadId`: ID of the associated lead
- `metadata`: Optional additional information

##### `info(message: string, leadId: number, context: string, metadata?: Partial<CreateLogDto>)`

Creates an INFO level log entry for general operational information.

**Parameters:**

- `message`: The log message
- `leadId`: ID of the associated lead
- `context`: The logging context (e.g., 'facebook', 'general')
- `metadata`: Optional additional information

##### `warning(message: string, leadId: number, metadata?: Partial<CreateLogDto>)`

Creates a WARNING level log entry for potentially problematic situations.

**Parameters:**

- `message`: The warning message
- `leadId`: ID of the associated lead
- `metadata`: Optional additional information

##### `error(message: string, leadId: number, context: string, metadata?: Partial<CreateLogDto>)`

Creates an ERROR level log entry for errors that don't interrupt operations.

**Parameters:**

- `message`: The error message
- `leadId`: ID of the associated lead
- `context`: The error context (e.g., 'facebook', 'api')
- `metadata`: Optional additional information

##### `critical(message: string, leadId: number, metadata?: Partial<CreateLogDto>)`

Creates a CRITICAL level log entry for severe errors that may require immediate attention.

**Parameters:**

- `message`: The critical error message
- `leadId`: ID of the associated lead
- `metadata`: Optional additional information

#### Integration Points

The LogsService is integrated throughout the application:

- Used by AppService for tracking lead processing
- Captures Facebook API interactions and errors
- Logs Telegram bot activities
- Records database operations for troubleshooting
