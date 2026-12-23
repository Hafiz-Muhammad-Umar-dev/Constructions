FROM node:24-alpine AS build
RUN apk add --no-cache openssl && npm install -g pnpm@10.12.1
WORKDIR /app
COPY . .
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/db?schema=public"
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @cm/shared build \
  && pnpm --filter @cm/validation build \
  && pnpm --filter @cm/database build \
  && pnpm --filter @cm/api build \
  && pnpm --filter @cm/worker build

FROM node:24-alpine AS runtime
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app /app
EXPOSE 4000
CMD ["sh", "-c", "node apps/worker/dist/index.js & node apps/api/dist/main.js"]
