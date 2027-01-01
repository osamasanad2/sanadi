# 34 — Backend implementation-ready foundation

Status: **implemented in-repo as contracts/schema/migration/tested core;
not deployed.** No hosting purchased, no database provisioned, no login,
no real data, no ZATCA/ETA connection or approval claim. The live site
remains the static synthetic-data preview.

## What landed

- `backend/openapi.yaml` — OpenAPI 3.1 contract for health, clients,
  tax registrations, invoices, submission attempts, Excel imports,
  tasks, and audit events, with stable errors, cursor pagination,
  optimistic concurrency, and required `Idempotency-Key` headers on
  creation/submission/import operations.
- `backend/prisma/schema.prisma` — PostgreSQL model for the full
  hierarchy (tenant, membership, service grant, business group, legal
  entity, branch, many tax registrations per entity, e-invoice
  profiles, EGS units), invoices/lines in integer minor units,
  append-only submission attempts/authority responses/audit, imports,
  documents, tasks, transactional outbox, and idempotency keys.
- `backend/prisma/migrations/0001_backend_foundation/migration.sql` —
  initial migration with composite `(tenant_id, id)` foreign keys,
  indexes for state/expiry/queue queries, append-only triggers, and
  row-level security policies driven by transaction-local
  `app.tenant_id` / `app.actor_id`.
- `backend/src/` — framework-agnostic, unit-tested core that the future
  NestJS modules will adapt: deny-by-default RBAC plus service-grant
  scope (`access.ts`), exact money, idempotency fingerprints/decisions,
  queue backoff/dead-letter/per-tenant fair queueing, outbox secret
  guard, invoice lifecycle transitions (`reliability.ts`), and the
  modular-monolith module map (`modules.ts`).

## Invariants

- IDs never grant access; cross-tenant resources behave as 404.
- A tax identifier never lives on a user or tenant; only hash, last4,
  and a KMS ciphertext reference are stored. No authority password,
  private key, or certificate field exists in schema or Git.
- Money/tax math is deterministic and exact; LLMs never calculate it.
- Heavy work is asynchronous and idempotent; one tenant cannot starve
  others (fair queueing, quotas, rate limits at the API edge).
- Country Packs stay isolated and versioned; generic modules contain no
  country conditionals and no invented jurisdiction rules.

## Remaining before a pilot

Owner decisions: hosting provider/region, budget, pilot office,
data-residency requirements. Then, in order: provision managed
PostgreSQL/Redis/object storage, run the migration against a disposable
database and prove RLS with cross-tenant integration tests, scaffold
NestJS modules over this core, auth + pilot CRUD, invoice/import flows,
load test at 2× the 1,000-office target, backup/restore drill, and
observability. Saudi pack work starts only from official sources
against the official sandbox, with no compliance claim before
qualification evidence.

See `backend/README.md` for the activation sequence and environment
contract, and ADR 0003 for the isolation/idempotency decision record.
