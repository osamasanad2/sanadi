# Backend architecture (planned)

## Decision
Start with NestJS modular monolith, REST/OpenAPI, Prisma, PostgreSQL, and a worker process using Redis/BullMQ when needed. Avoid microservices until measured scale or ownership warrants them.

## Modules
Identity/access, tenants/relationships, organizations, registrations, invoice domain, Country Packs/adapters, storage, tasks/notifications, reports, AI gateway, workflows, subscription, audit/security. Each owns domain types, application services, persistence mapping, and a public contract.

## Request flow
Authenticate → resolve workspace → authorize tenant/client/action → validate DTO → domain transaction → audit/outbox → stable error mapping. A tenant ID alone is never proof of authority.

## Integration
Country adapters handle serialization, validation, signing workflow, transport, response normalization, versions. Jobs use idempotency, bounded retries/backoff, timeouts, dead-letter handling, reconciliation. Keys/certs stay in backend-managed key/secret service.

## Scaling
Stateless API replicas, transaction-mode connection pooling, transactional
outbox to Redis/BullMQ worker pools, per-office quotas/fair queueing, read
replicas for reporting, and modular-monolith extraction seams are designed
in `docs/32-GLOBAL-PLATFORM.md` ("Scaling architecture"), with cohort gates
S1–S4 in `docs/27-DEVELOPMENT-ROADMAP.md`. Design only: no backend or
hosting exists yet.

## Acceptance
OpenAPI specifies scopes/errors/pagination/idempotency; cross-tenant tests deny access; migrations include rollout/rollback plan.
