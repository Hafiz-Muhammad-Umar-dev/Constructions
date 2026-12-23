# Construction Marketplace

A **Pakistan-first construction marketplace** that connects customers with professional
builders/construction providers and enables in-platform chat and online meetings.

> **Scope:** The platform only facilitates discovery, chat, and meetings. It does **not**
> execute construction work, manage on-site work, procure materials, hire labour, or
> administer construction contracts.

- **Initial market:** Pakistan (PKR, Asia/Karachi, English + Urdu-ready UI with RTL).
- **Roles:** Customer, Builder/Provider, Platform Admin.
- **Revenue model:** not finalized — pricing/charging rules live in configuration
  (`payment_policies`, `platform_settings`), never hardcoded.

## Repository layout

```
apps/
  web/       Next.js (App Router) + Tailwind + shared UI (@cm/ui), i18n (en/ur)
  api/       NestJS modular monolith (REST + session auth + RBAC, adapters)
  worker/    BullMQ background worker scaffold (jobs arrive in Phase 3)
packages/
  database/  Prisma schema (portable PG/MySQL), seed, client export
  shared/    roles, constants, meeting state machine
  validation/ Zod schemas shared by web and api
  ui/        shared shadcn-style components
  config/    tsconfig / eslint / prettier presets + dependency rules
  moderation/ (Phase 3)
infrastructure/
  docker/    docker-compose (Postgres, Redis, MinIO; MySQL behind a profile)
  env/       per-service .env.example files
  ci/        GitHub Actions workflows (Phase 5)
docs/architecture/  ADRs, open decisions, phase notes
```

## Prerequisites

- Node LTS (`.nvmrc` pins Node 24; `engines` requires `>=22`)
- pnpm 10 (`packageManager` is pinned)
- Docker (for Postgres, Redis, MinIO)

## Quick start

```bash
# 1. Install dependencies
pnpm install

# 2. Start infrastructure (Postgres + Redis + MinIO)
docker compose -f infrastructure/docker/docker-compose.yml up -d

# 3. Configure environment
cp .env.example .env

# 4. Generate Prisma client, push schema, seed sample cities & specialties
pnpm db:generate
pnpm db:push
pnpm db:seed

# 5. Create an admin user (optional)
pnpm --filter @cm/api create-admin admin@example.com Password123 "Platform Admin"

# 6. Run everything (web: 3000, api: 4000)
pnpm dev
```

Health check: `GET http://localhost:4000/health`.

## Root scripts

| Command                                                 | Description                                                |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| `pnpm dev`                                              | Run all apps in dev mode (Turborepo)                       |
| `pnpm build`                                            | Build packages and apps                                    |
| `pnpm lint`                                             | ESLint across the workspace (enforces dependency rules)    |
| `pnpm typecheck`                                        | TypeScript strict typecheck                                |
| `pnpm test`                                             | Unit tests (state machine, validation, crypto, formatting) |
| `pnpm format` / `format:check`                          | Prettier                                                   |
| `pnpm db:generate`                                      | `prisma generate`                                          |
| `pnpm db:push` / `db:migrate` / `db:seed` / `db:studio` | Database workflows (use root `.env`)                       |

## Switching PostgreSQL ↔ MySQL

Prisma's `provider` is static, so a small script rewrites it:

```bash
node packages/database/scripts/set-provider.mjs mysql
# then update DATABASE_URL to mysql://cm:cm@localhost:3306/construction_marketplace
docker compose -f infrastructure/docker/docker-compose.yml --profile mysql up -d db-mysql
```

The schema avoids native enums, `Json` columns, and engine-specific features. See
[ADR-0002](docs/architecture/adr-0002-portable-prisma.md).

## API surface (Phase 1)

Base path `/api/v1` (health stays at `/health`). Auth uses opaque bearer session tokens
(stored hashed in the DB; send `Authorization: Bearer <token>`).

| Method      | Path                                                    | Access                             |
| ----------- | ------------------------------------------------------- | ---------------------------------- |
| GET         | `/health`                                               | Public                             |
| POST        | `/auth/signup`                                          | Public (role: CUSTOMER or BUILDER) |
| POST        | `/auth/login`                                           | Public                             |
| POST        | `/auth/logout`                                          | Authenticated                      |
| GET         | `/auth/me`                                              | Authenticated                      |
| POST        | `/auth/password/forgot`                                 | Public (enumeration-safe)          |
| POST        | `/auth/password/reset`                                  | Public                             |
| GET / PATCH | `/users/me`                                             | Authenticated                      |
| PATCH       | `/users/me/settings`                                    | Authenticated                      |
| POST / GET  | `/organizations`                                        | Authenticated                      |
| GET / PATCH | `/organizations/:id`                                    | Org member (update: OWNER/ADMIN)   |
| POST        | `/organizations/:id/members`                            | Org OWNER/ADMIN                    |
| DELETE      | `/organizations/:id/members/:userId`                    | Org OWNER/ADMIN                    |
| GET         | `/admin/users`, `/admin/users/:id`, `/admin/audit-logs` | ADMIN (audit-logged)               |
| PATCH       | `/admin/users/:id/status`                               | ADMIN (audit-logged)               |

## Marketplace API (Phase 2)

| Method       | Path                                                                              | Access                                                                                        |
| ------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| GET          | `/providers`                                                                      | Public (search: `q`, `city`, `area`, `specialty`, `verifiedOnly`, `sort`, `page`, `pageSize`) |
| GET          | `/providers/me`                                                                   | Authenticated                                                                                 |
| GET / PATCH  | `/providers/:id`                                                                  | Public / Org OWNER-ADMIN                                                                      |
| GET          | `/discovery/locations`, `/discovery/specialties`, `/discovery/project-categories` | Public                                                                                        |
| GET / POST   | `/saved-builders`                                                                 | Authenticated                                                                                 |
| GET / DELETE | `/saved-builders/:providerProfileId`                                              | Authenticated                                                                                 |
| GET          | `/providers/:providerProfileId/projects`                                          | Public                                                                                        |
| GET          | `/providers/:providerProfileId/projects/manage`                                   | Org OWNER-ADMIN                                                                               |
| POST         | `/providers/:providerProfileId/projects`                                          | Org OWNER-ADMIN                                                                               |
| PATCH/DELETE | `/providers/:providerProfileId/projects/:projectId`                               | Org OWNER-ADMIN                                                                               |
| GET          | `/providers/:providerProfileId/reviews`                                           | Public                                                                                        |
| POST         | `/providers/:providerProfileId/reviews`                                           | Authenticated (not own org)                                                                   |
| GET          | `/reviews/mine`                                                                   | Authenticated                                                                                 |
| PATCH        | `/reviews/:id`                                                                    | Review author                                                                                 |
| DELETE       | `/reviews/:id`                                                                    | Review author or ADMIN                                                                        |

## Communication API (Phase 3)

| Method       | Path                                                     | Access                                   |
| ------------ | -------------------------------------------------------- | ---------------------------------------- |
| GET / POST   | `/conversations`                                         | Authenticated                            |
| GET          | `/conversations/:id`                                     | Conversation member                      |
| POST         | `/conversations/:id/read`                                | Conversation member                      |
| GET / POST   | `/conversations/:conversationId/messages`                | Conversation member                      |
| PATCH/DELETE | `/messages/:id`                                          | Message sender (delete: sender or ADMIN) |
| GET / POST   | `/reports`, `/reports/mine`                              | Authenticated                            |
| GET / PATCH  | `/admin/reports`, `/admin/reports/:id`                   | ADMIN (audit-logged)                     |
| GET          | `/admin/moderation-events`                               | ADMIN (audit-logged)                     |
| POST / GET   | `/meetings`                                              | Authenticated                            |
| GET          | `/meetings/:id`                                          | Meeting participant                      |
| POST         | `/meetings/:id/accept`, `/reject`, `/confirm`, `/cancel` | Meeting participant / builder            |
| POST         | `/meetings/:id/slots`                                    | Meeting participant                      |
| POST         | `/meetings/:id/join`, `/complete`, `/no-show`            | Meeting participant / builder            |

## Worker jobs

`apps/worker` runs BullMQ schedules against `REDIS_URL` (root `.env`):

- `meeting-sweep` every 5 minutes — expires stale unconfirmed meeting requests (after 7 days).
- `meeting-reminders` every minute — notifies participants of `CONFIRMED` meetings starting within 30 minutes.

## Verification API (Phase 4)

| Method | Path                       | Access                                |
| ------ | -------------------------- | ------------------------------------- |
| POST   | `/verifications`           | Authenticated (Org OWNER/ADMIN)       |
| GET    | `/verifications/mine`      | Authenticated                         |
| GET    | `/admin/verifications`     | ADMIN (audit-logged)                  |
| GET    | `/admin/verifications/:id` | ADMIN                                 |
| PATCH  | `/admin/verifications/:id` | ADMIN — approve/reject (audit-logged) |

## Admin settings API (Phase 4)

| Method       | Path                          | Access                        |
| ------------ | ----------------------------- | ----------------------------- |
| GET / POST   | `/admin/payment-policies`     | ADMIN (audit-logged)          |
| PATCH/DELETE | `/admin/payment-policies/:id` | ADMIN (audit-logged)          |
| GET          | `/admin/settings`             | ADMIN (audit-logged)          |
| PUT          | `/admin/settings/:key`        | ADMIN — upsert (audit-logged) |

## Payments API (Phase 4)

| Method | Path                                      | Access                                            |
| ------ | ----------------------------------------- | ------------------------------------------------- |
| GET    | `/payments/policies`                      | Authenticated (active, effective policies)        |
| POST   | `/payments/intents`                       | Authenticated (computes fee from policy)          |
| GET    | `/payments/transactions/mine`             | Authenticated                                     |
| POST   | `/payments/webhook`                       | Public — HMAC via `x-payment-signature: sha256=…` |
| GET    | `/admin/payments/transactions`            | ADMIN (audit-logged)                              |
| POST   | `/admin/payments/transactions/:id/refund` | ADMIN (audit-logged)                              |

Notes:

- Percentage fee policies treat `feeValue` as basis points (e.g. `250` = 2.5%) applied to the request's `baseAmount`.
- Webhook requests are verified against the raw body using `PAYMENT_WEBHOOK_SECRET`; duplicate `eventId`s are ignored idempotently.
- Captured payments and succeeded refunds write `FinancialLedger` entries; only platform-service fees are handled (no construction contract payments).

## Adapters (no provider hardcoded)

Interfaces live in `apps/api/src/adapters`. Default implementations are mocks/manual:

- `PaymentGateway` → `MockPaymentGateway` (signed-webhook stub, idempotency key)
- `VideoProvider` → `MockVideoProvider`
- `IdentityVerifier` → `ManualReviewVerifier` (no free NADRA API assumed)
- `StorageProvider` → `InMemoryStorageProvider` (S3/MinIO adapter next)
- `EmailPushProvider` → `MockEmailPushProvider` (logs email to console, incl. reset link)

## Deployed environment

- **Web (Vercel):** https://constructions-marketplace-web.vercel.app (Root Directory `apps/web`)
- **API (Vercel serverless):** https://constructions-marketplace-api.vercel.app
  (`/health`, `/api/v1`; repo-root project using `api/index.js` + `vercel.json` rewrites)
- **Database:** Neon PostgreSQL (`DATABASE_URL` configured in Vercel)
- **Worker jobs (Vercel + GitHub Actions):** protected cron endpoints at
  `/api/v1/internal/cron/meeting-sweep` and `/meeting-reminders`; Vercel Cron runs
  them daily (Hobby limit) and `.github/workflows/worker-cron.yml` runs them every
  5 minutes using the `CRON_SECRET` GitHub secret. The standalone BullMQ worker
  remains available for self-hosting with `REDIS_URL`.

## Documentation

- [Architecture index](docs/architecture/README.md)
- [ADR-0001 Modular monolith](docs/architecture/adr-0001-modular-monolith.md)
- [ADR-0002 Portable Prisma](docs/architecture/adr-0002-portable-prisma.md)
- [ADR-0003 Adapters](docs/architecture/adr-0003-adapter-pattern.md)
- [Phase 1 notes](docs/architecture/phase-1-foundation.md)
- [Phase 5 launch readiness](docs/architecture/phase-5-launch-readiness.md)
- [Open decisions](docs/architecture/open-decisions.md)

## Phase status

- [x] Phase 0 — Workspace setup
- [x] Phase 1 — Foundation
- [x] Phase 2 — Marketplace (portfolio, discovery, reviews)
- [x] Phase 3 — Communication (messaging, moderation, meetings, worker)
- [x] Phase 4 — Trust & payments
- [x] Phase 5 — Launch readiness
