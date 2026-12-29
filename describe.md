# Project Description — Construction Marketplace (BuildPK)

A Pakistan-first construction marketplace that connects customers with builders/construction
firms and enables in-platform chat and online meeting scheduling.

> **Scope:** discovery, chat, and meetings only. The platform does not execute construction
> work, manage on-site work, procure materials, hire labour, or administer construction
> contracts.

- **Initial market:** Pakistan (PKR, `Asia/Karachi`, English + Urdu UI with RTL)
- **Roles:** Guest, Customer, Builder (provider), Platform Admin
- **Revenue model:** not finalized — pricing rules live in configuration
  (`payment_policies`, `platform_settings`), never hardcoded

---

## Live URLs

| Service                      | URL                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| **Web (Next.js)**            | https://constructions-marketplace-web.vercel.app                                        |
| **API (NestJS serverless)**  | https://constructions-marketplace-api.vercel.app                                        |
| **API health**               | https://constructions-marketplace-api.vercel.app/health                                 |
| **API base**                 | https://constructions-marketplace-api.vercel.app/api/v1                                 |
| **Cron — meeting sweep**     | https://constructions-marketplace-api.vercel.app/api/v1/internal/cron/meeting-sweep     |
| **Cron — meeting reminders** | https://constructions-marketplace-api.vercel.app/api/v1/internal/cron/meeting-reminders |

- Vercel projects: `constructions-marketplace-web` (Root Directory `apps/web`) and
  `constructions-marketplace-api` (repo-root project via `api/index.js` + `vercel.json`).
- Database: **Neon PostgreSQL** (connection string configured in Vercel env vars).
- Cron endpoints are protected by the `CRON_SECRET` secret and are called by Vercel Cron
  (daily, Hobby limit) and by `.github/workflows/worker-cron.yml` (every 5 minutes).

---

## Repository Structure

This is a **pnpm + Turborepo monorepo**.

```
.
├── apps/
│   ├── web/                 Next.js 15 (App Router) frontend
│   ├── api/                 NestJS modular-monolith REST API
│   └── worker/              BullMQ background worker
├── packages/
│   ├── database/            Prisma schema, seed, client export
│   ├── shared/              roles, access helpers, constants, domain rules
│   ├── validation/          Zod schemas shared by web + api
│   ├── ui/                  shared component library
│   └── config/              shared tsconfig / eslint / prettier presets
├── api/index.js             Vercel serverless entry wrapping the NestJS app
├── infrastructure/
│   ├── docker/              docker-compose (Postgres, Redis, MinIO; MySQL profile)
│   ├── env/                 per-service .env.example files
│   └── ci/                  CI configuration
├── docs/architecture/       ADRs and phase notes
├── .github/workflows/       ci.yml, worker-cron.yml
├── Dockerfile               multi-stage node:24-alpine image for self-hosting
├── turbo.json               Turborepo task pipeline
├── vercel.json              rewrites + cron config for Vercel
├── pnpm-workspace.yaml      workspace definition
├── neon.ts                  Neon config
└── package.json             root scripts (dev, build, lint, test, typecheck, db:*)
```

### `apps/web` — Frontend

Next.js 15 App Router application, organized by role-based route groups:

- `app/(public)/` — landing page, builder search (`/builders`), builder profile
  (`/builders/[id]`), sign-in.
- `app/(customer)/` — customer workspace: `/dashboard`, `/saved`, `/messages`,
  `/meetings`, `/payments`.
- `app/(builder)/` — builder workspace: `/builder/profile`, `/builder/portfolio`,
  `/builder/messages`, `/builder/meetings`, `/builder/verification`.
- `app/(admin)/` — admin console: `/admin/reports`, `/admin/verification`,
  `/admin/payments`, `/admin/settings`.
- `app/layout.tsx`, `app/not-found.tsx`, `app/globals.css`, `app/icon.svg`
- `components/` — UI and feature components (auth form/nav, session provider, role gate,
  site header/footer, provider card, chat thread, conversation inbox, meetings list/detail,
  request-meeting form, review/portfolio/verification managers, admin managers, etc.).
- `lib/` — client data layer and helpers: `api.ts` (fetch wrapper), `auth.ts` (token +
  session cookie), `marketplace.ts`, `messaging.ts`, `meetings.ts`, `payments.ts`,
  `verification.ts`, `settings.ts`, `socket.ts`, `format.ts`.
- `messages/` — localization resources (`en.json`, `ur.json`).
- `i18n/` — next-intl request configuration.
- `middleware.ts` — server-side route guard that protects role routes before render.
- Config: `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `tsconfig.json`,
  `vitest.config.ts`.

### `apps/api` — Backend (NestJS modular monolith)

REST API served under `/api/v1` (health at `/health`):

- `src/modules/` — feature modules: `auth`, `users`, `organizations`, `providers`,
  `discovery`, `portfolio`, `reviews`, `messaging`, `moderation`, `meetings`, `payments`,
  `verification`, `admin`, `jobs`.
- `src/adapters/` — provider-agnostic interfaces + implementations for `email`, `identity`,
  `payment`, `storage`, `video`.
- `src/common/` — `guards/` (`SessionAuthGuard`, `RolesGuard`), `decorators/`
  (`@Public`, `@Roles`), `pipes/` (Zod validation), `serializers/`, `utils/` (crypto),
  `types/`.
- `src/config/env.ts` — Zod-validated environment schema.
- `src/prisma/` — Prisma service.
- `src/scripts/create-admin.ts` — admin bootstrap script.

### `apps/worker` — Background worker

BullMQ worker that runs scheduled jobs against `REDIS_URL`:

- `meeting-sweep` — expires stale unconfirmed meeting requests.
- `meeting-reminders` — notifies participants of confirmed meetings starting soon.

The same jobs are also exposed as protected internal cron endpoints so they work on
serverless (Vercel Cron / GitHub Actions), while the standalone BullMQ worker remains for
self-hosting.

### `packages/` — Shared packages

- **`database`** — Prisma schema (portable PostgreSQL/MySQL), seed script, client export.
- **`shared`** — role/access helpers (`getPrimaryAccessRole`, `hasAnyRole`,
  `homePathForRoles`), constants, meeting state machine, and domain helpers.
- **`validation`** — Zod schemas reused by both frontend and backend.
- **`ui`** — shared component library (Button, Input, Select, Label, Badge, Card,
  Textarea) built with Tailwind + `class-variance-authority`.
- **`config`** — shared TypeScript, ESLint, and Prettier presets plus dependency rules.

### Root / infrastructure

- **`api/index.js`** — Vercel serverless handler that wraps the compiled NestJS app
  (`apps/api/dist/bootstrap`).
- **`infrastructure/docker/docker-compose.yml`** — local Postgres, Redis, MinIO (MySQL
  behind a profile).
- **`infrastructure/ci/`** — CI workflow assets.
- **`.github/workflows/ci.yml`** — CI pipeline; **`worker-cron.yml`** — scheduled cron calls.
- **`docs/architecture/`** — ADRs (modular monolith, portable Prisma, adapter pattern) and
  phase notes.

---

## Tech Stack — What Is Used and Why

| Area                   | Technology / Tool                                                                                                   | Why                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo               | **pnpm workspaces + Turborepo**                                                                                     | Share types, validation, and UI across apps; cached incremental builds; consistent dependency management. pnpm is pinned (`pnpm@10.12.1`), Node `>=22` (`.nvmrc` pins 24).              |
| Frontend framework     | **Next.js 15 (App Router) + React 19 + TypeScript**                                                                 | Server components for the public catalog, file-based role route groups, and SSR/streaming; strict TypeScript for safer code.                                                            |
| Styling                | **Tailwind CSS + shared `@cm/ui`**                                                                                  | Consistent design tokens (ink/brand/sand palette), reusable accessible components, responsive layouts, 44px touch targets, visible focus rings.                                         |
| Internationalization   | **next-intl**                                                                                                       | English + Urdu with RTL support (`dir="rtl"`, Noto Nastaliq Urdu); messages in `messages/en.json` and `messages/ur.json`.                                                               |
| Session (client)       | **React Context (`SessionProvider`) + localStorage + cookie mirror**                                                | Keeps session state in the app; the token is mirrored into a `cm_session` cookie so the server-side middleware can authenticate requests.                                               |
| Route protection (web) | **`middleware.ts` + `RoleGate`**                                                                                    | `middleware.ts` guards protected routes server-side (redirects guests to `/sign-in`, enforces role per route by calling `/auth/me`); `RoleGate` in role layouts handles client-side UX. |
| Backend framework      | **NestJS (modular monolith) + REST `/api/v1`**                                                                      | Clear module boundaries with dependency injection, guards, pipes, and decorators; a single deployable with manageable complexity.                                                       |
| Auth                   | **Opaque bearer session tokens + bcryptjs**                                                                         | 32-byte random tokens stored SHA-256-hashed in the DB; passwords hashed with bcrypt (10 rounds); sessions revocable and expiring; rate-limited with `@nestjs/throttler`.                |
| RBAC                   | **Global `SessionAuthGuard` + `RolesGuard`**                                                                        | Guards registered via `APP_GUARD`; `@Public()` for open routes and `@Roles(...)` for CUSTOMER/BUILDER/ADMIN.                                                                            |
| Validation             | **Zod (`@cm/validation`)**                                                                                          | One source of truth for input rules shared by the API validation pipe and the frontend.                                                                                                 |
| Security               | **helmet, CORS, throttling, HMAC webhooks, audit logging**                                                          | Hardened HTTP headers, restricted origins, abuse protection, signed payment webhooks, and admin action auditing.                                                                        |
| Database               | **Prisma ORM + PostgreSQL (Neon)**                                                                                  | Type-safe data access and migrations; the schema stays portable (no native enums, no JSON columns) so PostgreSQL ↔ MySQL can be switched with a script.                                 |
| Background jobs        | **BullMQ + Redis**, plus **Vercel Cron / GitHub Actions**                                                           | Reliable scheduled jobs when self-hosted; protected internal cron endpoints for serverless (Vercel Hobby limits).                                                                       |
| Payments               | **PaymentGateway adapter + ledger models**                                                                          | Only platform service fees are handled; fee rules come from config (`payment_policies`), HMAC-verified webhooks with idempotency, append-only `FinancialLedger`.                        |
| External providers     | **Adapter pattern** (`PaymentGateway`, `VideoProvider`, `IdentityVerifier`, `StorageProvider`, `EmailPushProvider`) | Keeps third-party providers swappable and not hardcoded; current defaults are mock/manual implementations.                                                                              |
| Testing                | **Vitest (web/shared) + Jest (api)**                                                                                | Unit tests for validation, access logic, crypto, formatting, and the meeting state machine.                                                                                             |
| Tooling / quality      | **ESLint (flat config + dependency rules), Prettier, Husky + lint-staged, `tsc` strict**                            | Consistent formatting, linted dependency boundaries, pre-commit checks, and strict typechecking.                                                                                        |
| Deployment             | **Vercel (web + API serverless), Neon Postgres, Docker + GitHub Actions**                                           | Managed hosting with serverless API and database; Dockerfile (`node:24-alpine`, multi-stage) available for self-hosting API + worker; CI and cron via GitHub Actions.                   |

---

## Access Model (Roles & Route Groups)

- **GUEST** — public pages only (`/`, `/builders`, `/builders/[id]`, `/sign-in`).
- **CUSTOMER** — customer workspace (`/dashboard`, `/saved`, `/messages`, `/meetings`,
  `/payments`).
- **BUILDER** — builder workspace (`/builder/profile`, `/builder/portfolio`,
  `/builder/messages`, `/builder/meetings`, `/builder/verification`).
- **ADMIN** — admin console (`/admin/reports`, `/admin/verification`, `/admin/payments`,
  `/admin/settings`).

Access is enforced on **both** sides:

- **Frontend:** `middleware.ts` redirects guests to `/sign-in` and wrong-role users to their
  role home; the `RoleGate` component backs this up in the layouts.
- **Backend:** `SessionAuthGuard` + `RolesGuard` + `@Roles(...)` / `@Public()` on every
  controller.

---

## How It Fits Together (Request Flow)

1. The Next.js web app renders pages and calls the REST API (`NEXT_PUBLIC_API_URL`, base
   path `/api/v1`) with an `Authorization: Bearer <token>` header.
2. `middleware.ts` checks the `cm_session` cookie on protected routes and validates the
   session against `GET /api/v1/auth/me` before rendering.
3. The NestJS API validates the bearer token in `SessionAuthGuard`, enforces roles in
   `RolesGuard`, validates input with Zod, and persists via Prisma to Neon Postgres.
4. Payment webhooks are HMAC-verified; captured payments/refunds write ledger entries.
5. Background jobs (BullMQ worker or the protected cron endpoints) run meeting cleanup and
   reminders on a schedule.

---

## Deployment Layout

- **Web:** Vercel project `constructions-marketplace-web` (root directory `apps/web`).
- **API:** Vercel serverless project `constructions-marketplace-api` using `api/index.js`
  and `vercel.json` rewrites (`/(.*)` → `/api`), with crons declared in `vercel.json`.
- **Database:** Neon PostgreSQL.
- **Worker jobs:** Vercel Cron + GitHub Actions hitting the protected cron endpoints;
  standalone BullMQ worker available for self-hosting.
- **Self-hosting:** `Dockerfile` builds the API and worker on `node:24-alpine`.
