# CI/CD

GitHub Actions workflows live in `.github/workflows/`.

- `ci.yml` — runs on pushes to `main` and on pull requests:
  - **quality**: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`
  - **build**: `pnpm build` across all apps and packages
  - **prisma-schema**: validates and generates the Prisma schema with both
    PostgreSQL and MySQL providers

Run the same checks locally before pushing:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```
