# ADR 0003: Tenant isolation, idempotency, and transactional outbox

- Status: Accepted (foundation implemented in-repo, not deployed)
- Date: 2027-01-02

## Context

SANDI offices manage many client organizations, so a single isolation
failure leaks one client's financial data to another office. Invoice
submission and Excel import are retry-prone, heavy, and must never
double-post. Hosting is deliberately undecided, so these guarantees are
encoded now as schema, migration, contracts, and tested pure logic that
the future NestJS modular monolith adapts rather than reinvents.

## Decision

- Authorization is deny-by-default: active membership, role permission,
  and an unexpired service grant covering the business group are all
  required for client-scoped work. IDs never grant access and
  cross-tenant resources return a scoped 404.
- Every tenant-owned table carries `tenant_id`, a composite
  `(tenant_id, id)` unique key, and composite foreign keys, so the
  database itself rejects cross-tenant references. PostgreSQL row-level
  security keyed by transaction-local `app.tenant_id`/`app.actor_id`
  adds defense in depth for API and worker connections alike.
- Creation, submission, and import operations require idempotency keys
  unique per tenant; same key + same payload replays, same key +
  different payload conflicts (409), in-progress waits.
- Domain changes write transactional outbox rows in the same database
  transaction; a relay publishes to per-tenant fair queues with bounded
  retries, deterministic jitter, and dead-lettering.
- Audit events, authority responses, and finished submission attempts
  are append-only, enforced by database triggers.

## Consequences

The pilot can start from reviewed contracts and schema the day hosting
is approved, with isolation proven by unit tests now and by disposable-
database integration tests before real data. Costs: composite keys make
queries and Prisma relations more verbose, RLS requires disciplined
transaction context in every worker, and idempotency storage needs
expiry cleanup. All three are cheaper than retrofitting isolation or
exactly-once semantics after launch.
