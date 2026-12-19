# ADR-0001: Modular monolith (single NestJS API)

## Status

Accepted

## Context

The marketplace needs to move quickly with a small team. Splitting into
microservices would add operational overhead (deployments, service discovery,
distributed tracing, cross-service transactions) without a clear scaling need.

## Decision

Use a **single NestJS application** (`apps/api`) organised as a modular
monolith. Each business domain is a Nest module under `src/modules/<domain>`
with its own controller, service, DTOs, and explicit imports/exports.

Module boundaries:

- `auth`, `users`, `organizations`, `portfolio`, `discovery`, `messaging`,
  `meetings`, `payments`, `verification`, `reviews`, `notifications`, `admin`
- Cross-module access happens only through exported services, never by reaching
  into another module's internals.

## Consequences

- One deployable API and one database transaction boundary.
- Modules can later be extracted if a clear need arises.
- Background work goes to the separate `apps/worker` process (BullMQ) — that is
  a process split, not a microservice split.
