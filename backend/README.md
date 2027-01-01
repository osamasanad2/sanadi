# SANDI backend foundation (implementation-ready, not deployed)

Status: **contracts, schema, migration, and tested domain core are in the
repository. No server is running, no hosting is purchased, no database
exists, and there is no ZATCA/ETA connection or compliance claim.** The
public preview remains the static synthetic-data frontend.

## What is here

| Path | Contents |
| --- | --- |
| `openapi.yaml` | OpenAPI 3.1 contract: clients, registrations, invoices, submission attempts, imports, tasks, audit, stable errors, cursor pagination, idempotency headers |
| `prisma/schema.prisma` | PostgreSQL model: tenant hierarchy, memberships/RBAC, service grants, business groups, legal entities, branches, many tax registrations per entity, e-invoice profiles, EGS units, invoices/lines, attempts/responses, imports, documents, tasks, audit, outbox, idempotency keys |
| `prisma/migrations/0001_backend_foundation/migration.sql` | Initial migration: enums, composite tenant foreign keys, indexes, append-only triggers, row-level security policies |
| `src/access.ts` | Deny-by-default RBAC + service-grant authorization, tenant scope, cross-tenant 404 semantics |
| `src/reliability.ts` | Exact money, idempotency decisions/fingerprints, queue backoff/dead-letter/fair queueing, outbox guard, invoice lifecycle transitions |
| `src/modules.ts` | Modular-monolith module map and stable API error shape |
| `src/backend-foundation.test.ts` | Cross-tenant, RBAC, idempotency, queue, money, outbox, and lifecycle tests (run by root `pnpm test`) |

## Decisions encoded

- **Modular monolith first** (NestJS when hosting is approved). Each entry
  in `src/modules.ts` becomes one Nest module; guards adapt requests into
  `access.ts` types, repositories always carry `tenantScope()`, and
  workers reuse `reliability.ts` policies through BullMQ adapters.
- **Tenant isolation in depth:** application authorization, composite
  `(tenant_id, id)` foreign keys that make cross-tenant references
  impossible in the database, and PostgreSQL RLS keyed by
  transaction-local `app.tenant_id` / `app.actor_id` settings.
- **Hierarchy is mandatory:** office tenant → membership → service grant →
  business group → legal entity → branch; legal entity → many tax
  registrations → e-invoice profiles → EGS units. A tax identifier never
  lives on a user or tenant, is stored as hash + last4 + KMS ciphertext
  reference, and no authority-password field exists anywhere.
- **Money** is integer minor units plus ISO 4217 currency, never floats.
  Deterministic engines own tax/money math; LLMs never calculate either.
- **Reliability:** idempotency keys on creation/submission/import,
  transactional outbox to queues, bounded retries with deterministic
  jitter, dead-lettering, per-tenant fair queueing and quotas, optimistic
  concurrency via `version`, append-only audit/attempt/response history.
- **Country Packs** are isolated, versioned, effective-dated adapters.
  The generic invoice lifecycle knows states only; jurisdiction rules
  arrive later from dated official sources with sandbox evidence.

## Environment contract (names only, no values in Git)

When hosting is approved the API/worker will read `DATABASE_URL`,
`REDIS_URL`, `OBJECT_STORAGE_ENDPOINT`, `OBJECT_STORAGE_BUCKET`,
`SECRET_STORE_PROVIDER`, and `APP_ENV` from the platform secret store.
Certificates and private keys stay in that store, never in Git, the
frontend, or PostgreSQL rows (only `credential_ref` pointers).

## Activation sequence after the owner hosting decision

1. Provision managed PostgreSQL + Redis + private object storage in the
   approved region; create least-privilege app/worker/auth DB roles.
2. `prisma migrate deploy` with this migration; verify RLS with
   cross-tenant integration tests before any real data.
3. Scaffold NestJS modules per `src/modules.ts`, wiring guards,
   repositories, outbox relay, and BullMQ workers to the tested core.
4. Auth + pilot-office client/registration CRUD replacing demo data.
5. Invoice lifecycle + Excel import on the real API; load test at twice
   the 1,000-office target, backup/restore drill, observability/SLOs.
6. Saudi Country Pack against the official sandbox only; no compliance
   claim before qualification evidence.

## Checks

Root checks cover this folder: `pnpm lint`, `pnpm typecheck`,
`pnpm test`, `pnpm build` (static preview unchanged). The Prisma schema
and SQL are reviewed artifacts until a database exists to migrate; they
must be validated against a disposable PostgreSQL in step 2 above.
