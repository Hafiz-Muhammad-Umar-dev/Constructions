# Phase 5 — Launch Readiness

This document captures the launch checklist, required configuration, and known
pre-launch gaps. Anything listed as a mock adapter must be replaced or accepted
before exposing the platform to real users.

## CI pipeline

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests:

- **quality** — `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`
- **build** — `pnpm build` (packages + API + web + worker)
- **prisma-schema** — validates and generates the Prisma schema with both
  `postgresql` and `mysql` providers via `packages/database/scripts/set-provider.mjs`

## Current hosted environment

| Component | Host                                                | Notes                                                                                                                                                                          |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web       | Vercel (`constructions-marketplace-web`)            | Root Directory `apps/web`; `NEXT_PUBLIC_API_URL` set to the API alias                                                                                                          |
| API       | Vercel serverless (`constructions-marketplace-api`) | Repo root; `api/index.js` handler, `vercel.json` rewrites, Prisma targets include Vercel and Alpine engines                                                                    |
| Database  | Neon PostgreSQL                                     | Schema pushed and seeded with locations, specialties, project categories                                                                                                       |
| Redis     | Railway Redis + TCP proxy                           | `REDIS_URL` configured in Vercel/API env and local `.env`                                                                                                                      |
| Worker    | Vercel serverless cron endpoints + GitHub Actions   | `/api/v1/internal/cron/*` protected by `CRON_SECRET`; Vercel Cron daily (Hobby limit) + `worker-cron.yml` every 5 minutes; standalone BullMQ worker available for self-hosting |

## Required environment

| Variable                                                                                        | Notes                                                                              |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                  | PostgreSQL or MySQL connection string (Neon in hosted setup)                       |
| `REDIS_URL`                                                                                     | Required by the BullMQ worker (Railway Redis in hosted setup)                      |
| `APP_SECRET`                                                                                    | Long random value in production                                                    |
| `CORS_ORIGIN`, `APP_WEB_URL`                                                                    | Production web origin(s)                                                           |
| `PAYMENT_WEBHOOK_SECRET`                                                                        | HMAC secret for `POST /payments/webhook` (`x-payment-signature: sha256=…`)         |
| `CRON_SECRET`                                                                                   | Bearer secret required by `/api/v1/internal/cron/*` (Vercel Cron + GitHub Actions) |
| `SESSION_TTL_HOURS`, `PASSWORD_RESET_TTL_MINUTES`                                               | Auth lifetimes                                                                     |
| `S3_*`                                                                                          | Object storage adapter (MinIO locally)                                             |
| `EMAIL_FROM`, `SMTP_URL`                                                                        | Email adapter                                                                      |
| `PAYMENT_PROVIDER`, `VIDEO_PROVIDER`, `IDENTITY_VERIFIER`, `STORAGE_PROVIDER`, `EMAIL_PROVIDER` | Adapter selection (currently mock/manual only)                                     |

Copy `.env.example` to a gitignored `.env`, then fill in values. Neon users can
run `neon init -y --org-id <org> --project-id <project>` to populate the database
variables.

## Database and seed

```bash
pnpm db:generate
pnpm db:push          # or db:migrate in environments using migrations
pnpm db:seed          # locations, specialties, project categories
pnpm --filter @cm/api create-admin admin@example.com 'StrongPassword123' 'Platform Admin'
```

## Pre-launch verification

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

- `GET /health` returns `{ status: 'ok' }`.
- The worker connects to Redis and logs `communication worker ready`.
- Webhook signature verification rejects unsigned requests.

## Adapter readiness

| Adapter             | Current implementation    | Launch note                                                             |
| ------------------- | ------------------------- | ----------------------------------------------------------------------- |
| `PaymentGateway`    | `MockPaymentGateway`      | Replace with chosen gateway; keep signed webhook + idempotency behavior |
| `VideoProvider`     | `MockVideoProvider`       | Replace with managed WebRTC provider                                    |
| `IdentityVerifier`  | `ManualReviewVerifier`    | Manual admin review (no NADRA integration assumed)                      |
| `StorageProvider`   | `InMemoryStorageProvider` | Replace with S3-compatible adapter for persistent uploads               |
| `EmailPushProvider` | `MockEmailPushProvider`   | Replace with real email/push delivery                                   |
| Realtime chat       | REST polling (5s)         | Socket.IO optional; see `apps/web/lib/socket.ts`                        |

## Known launch gaps / decisions

- Payment gateway, pricing/revenue model, video provider and identity provider
  remain configurable open decisions (`open-decisions.md`).
- Payment policy fee triggers are data-driven; meetings do not auto-block on
  payment unless product policy says so.
- Worker email delivery is still mock logging until `EmailPushProvider` is
  wired to a real provider.
