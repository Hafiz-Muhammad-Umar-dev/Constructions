# Open Decisions

These decisions are **intentionally unresolved**. Code must stay configurable;
do not hardcode any of them.

| #   | Decision                                                       | Current state                                                                                     | How it is kept configurable                                                                          |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | PostgreSQL vs MySQL                                            | PostgreSQL is the docker-compose default                                                          | Prisma portable schema + `packages/database/scripts/set-provider.mjs` + `DATABASE_PROVIDER` env      |
| 2   | Payment gateway                                                | Mock gateway only                                                                                 | `PaymentGateway` adapter interface (`apps/api/src/adapters/payment`) selected via `PAYMENT_PROVIDER` |
| 3   | Pricing / revenue model                                        | No charges executed; policies are data                                                            | `payment_policies` table (configurable rows) + `PlatformSetting` key/value                           |
| 4   | Exact payment trigger (e.g. on meeting confirm vs. on request) | Not enforced; state machine allows both `ACCEPTED -> CONFIRMED` and `ACCEPTED -> PAYMENT_PENDING` | `payment_policies.trigger` column; server transition rules in `@cm/shared` treat payment as optional |
| 5   | Builder eligibility (company-only vs individuals)              | Organizations are the provider entity; individuals can own a single-member org                    | `organizations` + `organization_members`; policy check isolated in organizations module              |
| 6   | Video provider                                                 | Mock only                                                                                         | `VideoProvider` adapter interface (`apps/api/src/adapters/video`)                                    |
| 7   | NADRA / identity verification                                  | Manual review (`PENDING -> APPROVED                                                               | REJECTED`)                                                                                           | `IdentityVerifier` adapter interface + `verification_cases` table |
| 8   | International expansion                                        | Pakistan only (PKR, Asia/Karachi)                                                                 | Currency + timezone are fields/constants, `Location.country` defaults to `PK`                        |

## Notes

- The platform only facilitates discovery, chat, and meetings. It does not
  execute construction work, procure materials, hire labour, or administer
  construction contracts. Construction contract payments are out of scope for
  the in-platform ledger, which records platform-service fees only.
