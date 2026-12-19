# ADR-0002: Prisma with switchable PostgreSQL/MySQL provider

## Status

Accepted

## Context

The production database engine is **not finalized** (PostgreSQL vs MySQL).
We need an ORM and schema that work identically on both engines.

## Decision

Use **Prisma** with portability constraints:

- No native enums — status/role columns are `String` with application-level
  enums and the meeting state machine in `@cm/shared`.
- No `Json` columns — store JSON as `String` (`*Json` fields) or normalised rows.
- No engine-specific types, extensions, partial indexes, or raw SQL.
- Money is stored as integer **minor units** (paisa) plus ISO currency code.
- Timestamps are stored in UTC; display uses `Asia/Karachi` (PKT).

Prisma's datasource `provider` is static, so we keep a script:
`packages/database/scripts/set-provider.mjs` rewrites the provider in
`prisma/schema.prisma`.

```bash
# Switch to MySQL
node packages/database/scripts/set-provider.mjs mysql
# Then update DATABASE_URL to mysql://cm:cm@localhost:3306/construction_marketplace
```

The default docker-compose runs PostgreSQL. A MySQL service is included behind
the `mysql` compose profile (`docker compose --profile mysql up -d db-mysql`).

## Consequences

- Schema and queries behave identically on both engines.
- Slightly less flexibility (no native enums/jsonb) is accepted for portability.
