# Phase 1 — Foundation

## What was built

### `@cm/database`

- Full MVP Prisma schema across Identity, Providers, Portfolio, Discovery,
  Communication, Meetings, Payments, Trust & operations (portable PG/MySQL style).
- Seed script with Pakistani cities/areas, specialties, project categories.
- `scripts/set-provider.mjs` to switch PostgreSQL ↔ MySQL.
- Exports `prisma` singleton, `createPrismaClient`, and all Prisma types/models.

### `@cm/shared`

- `USER_ROLES` (`CUSTOMER`, `BUILDER`, `ADMIN`), self-signup roles.
- `ORGANIZATION_MEMBER_ROLES` (`OWNER`, `ADMIN`, `MEMBER`).
- **Meeting state machine** with validated transitions + `InvalidMeetingTransitionError`,
  unit tested. Payment step is optional: `ACCEPTED → CONFIRMED` directly, or
  `ACCEPTED → PAYMENT_PENDING → CONFIRMED`.
- Constants: `DEFAULT_CURRENCY=PKR`, `DEFAULT_TIMEZONE=Asia/Karachi`,
  `SUPPORTED_LOCALES=['en','ur']`, platform disclaimer.

### `@cm/validation`

- Zod schemas (`.strict()`): signup/login/forgot/reset, profile/settings updates,
  organization create/update, add member, pagination.
- Password policy: 8–128 chars, letter + number. PK mobile format validated.

### `@cm/ui`

- `Button` (CVA variants), `Input`, `Label`, `Card` primitives, `cn` helper.

### `apps/api` (NestJS modular monolith)

- `ConfigModule` with Zod-validated env; `helmet`, CORS from env, global prefix
  `api/v1` (health excluded), global exception filter, request logger.
- Global guards: `ThrottlerGuard` → `SessionAuthGuard` → `RolesGuard`. Public routes
  opt out with `@Public()`; role-restricted routes use `@Roles(...)`.
- Auth: bcrypt password hashing; opaque session tokens stored as SHA-256 hashes with
  expiry/revocation; login/signup/logout/me; password reset tokens (hashed, single use,
  expires, revokes all sessions); rate limited; password reset email via adapter.
- Users: me, profile update, settings.
- Organizations: create (creator = OWNER, builder orgs get a ProviderProfile),
  list/get, update, add/remove members with org-level role checks
  (only OWNER can grant ADMIN / remove admins; owner cannot be removed).
- Admin: `@Roles('ADMIN')` endpoints for users and audit logs; every admin action and
  admin view is written to `admin_actions` with actor, action, entity, metadata, IP.
- Adapters (interfaces + default implementations): payment (mock, HMAC webhook
  verification stub), video (mock), identity (manual review, `PENDING` only),
  storage (in-memory stub), email/push (mock logger).
- Unit tests: crypto/session token helpers.

### `apps/web` (Next.js App Router)

- Tailwind + shared `@cm/ui` components, `next-intl` with `en`/`ur` messages and
  `dir="rtl"` when Urdu is selected (cookie `NEXT_LOCALE`, defaults to `en`).
- Route groups: `(public)` home + builders; `(customer)` dashboard/inquiries/messages/
  meetings; `(builder)` `/builder/*`; `(admin)` `/admin/*` (placeholder screens).
- Lib: `apiFetch` wrapper (`NEXT_PUBLIC_API_URL`, bearer token), auth token helpers,
  socket URL placeholder, PKR + Asia/Karachi formatting helpers with tests.

### `apps/worker`

- Minimal worker process scaffold; BullMQ queues arrive in Phase 3.

## Security baseline implemented

- Strict input validation (Zod), unknown fields rejected.
- Passwords hashed (bcrypt cost 10, pure-JS bcryptjs); sessions/reset tokens stored hashed only.
- Auth endpoints rate limited; generic error messages on login and forgot-password.
- `helmet`, CORS allowlist, strict TypeScript, ESLint dependency rules.
- Admin access logging (`admin_actions`) for sensitive admin views.
- No sensitive identity documents stored (verification stores status/reference only).

## Deferred to later phases

- Socket.IO gateway + messaging + moderation package (Phase 3).
- BullMQ queues and Redis wiring in worker (Phase 3).
- Real S3-compatible storage adapter for portfolio media (Phase 2).
- Verification/payment flows and ledger (Phase 4).
- CI pipelines, backup/monitoring docs (Phase 5).
