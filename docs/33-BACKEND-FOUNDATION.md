# 33 — Backend Foundation (next phase, hosting later)

Status: **contracts/schema/migration/tested core implemented in-repo
(`backend/`, see `34-BACKEND-IMPLEMENTATION-READY.md`); no server deployed
and no hosting purchased.**
The static preview remains synthetic-data only. This document queues the
first backend phase so it can start the day hosting is approved.

## Shape

- Modular monolith (NestJS + TypeScript strict), PostgreSQL, Redis +
  BullMQ workers, S3-compatible object storage. No microservices or
  Kubernetes until measured need.
- Stateless API instances behind a load balancer; horizontal scale by
  adding instances. Designed for the first 1,000 offices without a
  rewrite (see scaling gates in `32-GLOBAL-PLATFORM.md`).

## Module boundaries

Identity & access · tenants/offices · clients (business groups, legal
entities, branches) · tax registrations · invoicing engine · country
packs (SA first, EG second; adapters isolated, no scattered country
conditionals) · Excel import · documents · notifications · audit ·
subscriptions · AI gateway (read → draft → execute-with-approval;
deterministic engines own all tax/money math).

## Contracts before code

- OpenAPI-first REST contracts with versioned DTOs; the frontend data
  layer swaps mock repositories for API clients without screen rewrites.
- Money as integer minor units / NUMERIC, never floats. Idempotency
  keys on invoice creation and submission. Optimistic concurrency on
  editable records.
- Tenant isolation: every row carries `tenant_id`; row-level security
  as defense in depth; per-tenant quotas and rate limits so one office
  cannot starve others (noisy-neighbor protection).
- Async by default for heavy work: invoice submission, Excel import,
  PDF generation, OCR — queues with retry, dead-letter, and status
  polling/webhooks.
- Audit log append-only; secrets and certificates only in a managed
  secret store, never in Git or the frontend. No government portal
  passwords stored, ever.

## Phase gates

1. Contracts + schema + auth/RBAC + tenant isolation tests.
2. Client/registration CRUD replacing demo data for one pilot office.
3. Invoice lifecycle + Excel import on the real API.
4. Saudi country pack against official sandbox only; no compliance
   claim before qualification evidence.
5. Load test at 2× the 1,000-office target, backup/restore drill,
   observability (logs, metrics, traces, alerts, SLOs) before pilot.

## Owner decisions needed to start

Hosting provider/region and budget · pilot office · data-residency
requirements · subscription pricing. Until then: design only.
