# SANDI backend (pilot activation)

Status: **pilot API server + PostgreSQL activation is implemented and
tested** (ADR 0004). The owner runs it on his Ubuntu device via Docker
Compose for workflow testing with a Saudi accountant friend, using
synthetic data. **No ZATCA/ETA connection, no compliance claim, not
production hosting.** Real client data is gated (see `PILOT-UBUNTU.md`).

Run it: see [`PILOT-UBUNTU.md`](PILOT-UBUNTU.md) — `cp .env.example .env`,
fill locally generated secrets, `docker compose up -d --build`,
`docker compose exec api node dist/server/seed.js`,
`curl http://127.0.0.1:4000/health`.

API surface (Bearer session + `x-tenant-id` header):
`GET /health`, `POST /auth/login|logout`, `GET /auth/me`,
clients CRUD (`/clients`, archive on DELETE),
`/clients/:id/tax-registrations` (identifier stored as HMAC + last4
only), invoices CRUD (`/invoices`, integer minor-unit totals,
idempotency keys, manual states draft/validating/failed only —
cleared/reported reserved for the future authority adapter).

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
| `server/` | Pilot API server (Node HTTP + `pg` only): auth, RBAC wiring, clients/registrations/invoices, migrate + seed scripts |
| `prisma/migrations/0002_auth_sessions/` | scrypt password hashes, hashed sessions, narrow SECURITY DEFINER pre-auth lookups |
| `Dockerfile`, `docker-compose.yml`, `.env.example` | Ubuntu pilot deployment, ports bound to 127.0.0.1 only |
| `scripts/backup.sh`, `scripts/restore.sh` | Pilot backup/restore drill |
| `PILOT-UBUNTU.md` | Exact Ubuntu commands, accountant test checklist, security gates |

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

## Checks

Root checks cover the frontend and domain core: `pnpm lint`,
`pnpm typecheck`, `pnpm test`, `pnpm build`. Backend server:
`cd backend && npm ci && npm run build` (own tsconfig/deps).
RLS integration test against a migrated synthetic database:
`SANDI_INTEGRATION_DATABASE_URL=postgres://sandi_app:...@localhost:5432/sandi_dev pnpm vitest run backend/server/rls.integration.test.ts`.

Next after pilot feedback: member invite/roles API, Excel import on the
real API, frontend wiring to the API, Saudi Country Pack against the
official sandbox only (no compliance claim before qualification),
managed hosting decision for production.
