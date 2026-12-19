# ADR-0003: Adapter pattern for external services

## Status

Accepted

## Context

Several external providers are undecided (payment gateway, video provider,
NADRA verification API). Integrations must not leak provider-specific details
into domain modules.

## Decision

Every external dependency sits behind an interface in `apps/api/src/adapters`:

| Port                  | Interface           | Default implementation                          |
| --------------------- | ------------------- | ----------------------------------------------- |
| Payment               | `PaymentGateway`    | `MockPaymentGateway`                            |
| Video meetings        | `VideoProvider`     | `MockVideoProvider`                             |
| Identity verification | `IdentityVerifier`  | `ManualReviewVerifier`                          |
| Object storage        | `StorageProvider`   | `LocalS3CompatibleStorage` (MinIO in local dev) |
| Email / push          | `EmailPushProvider` | `MockEmailPushProvider` (logs to console)       |

Domain modules depend only on the interfaces (via Nest injection tokens).
Concrete implementations are selected by configuration and bound in a single
adapter module.

## Consequences

- Swapping in a real provider is a new adapter class plus a config change.
- Tests can use mocks without network access.
