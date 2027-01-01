# Development roadmap

Exit each stage on reviewed evidence; compliance stages require current
official sources and qualified review. No phase carries a promised date, and
no phase is marketed or sold before its exit gate passes. Strategy and gate
definitions are in `docs/32-GLOBAL-PLATFORM.md`.

## Sequencing (honest)

- **Now:** static preview with synthetic/mock data only. No backend, login,
  persistence, public API, marketplace, enterprise identity, connected AI, or
  authority connection (ZATCA, ETA, or other) exists yet.
- **First commercial product:** Saudi e-invoicing office for
  accounting/business service providers (phases 5–10).
- **Second country:** Egypt (phase 13), as an independent Country Pack through
  the full country launch gate; Saudi rules and evidence do not transfer.
- **Global:** further countries, industries, ecosystem, and enterprise tracks
  follow one gate at a time. "Global" is the core architecture direction
  (multi-country / multi-currency / multi-language), not a simultaneous
  launch or a promised country list.

## Horizons

| Horizon | Covers | Exit gate |
|---|---|---|
| A. Preview (now) | Phases 0–4 | Honest mock labelling; lint/type/test/build/export; no integration claims |
| B. Saudi pilot | Phases 5–10 | Official-source review, fixtures, authorized sandbox evidence, isolation/security tests, privacy review, pilot sign-off |
| C. Saudi commercial | Hardening after pilot | Pilot exit criteria, restore drill, billing/support readiness, claims checked against evidence |
| D. Egypt | Phase 13 | Country launch gate in `docs/32-GLOBAL-PLATFORM.md`, with Egyptian sources and local review |
| E. Ecosystem beta | Phase 17 | Stable production core, scoped API credentials, webhook signing/replay, developer sandbox pilot |
| F. Enterprise track | Phase 18 | SSO/SCIM and RBAC/ABAC evidence, audit export, residency only where actually operated |
| G. AI tiers | Phase 11, staged read → draft → execute-with-approval | Per-tier evaluation, isolation/injection tests, approval/audit, no LLM tax/money math |
| H. Global expansion | Phases 14–16, 19–20 | Per-country launch gate and per-industry acceptance, including country × industry combination tests |

Tracks E–G may run in parallel once their entry conditions hold; they do not
change the Saudi-first, Egypt-second country sequence.

## Phases

| Phase | Goal/deliverables | Dependencies/risks | Tests and exit |
|---|---|---|---|
| 0 Repo/docs | writable repo, docs, ADR | metadata/auth | docs reviewed, remote verified |
| 1 Frontend | shell, locale, tokens, facade | stable package set | lint/type/build/export, RTL/LTR |
| 2 Dashboard/clients | portfolio, filters/details | domain fixtures | responsive and role-state review |
| 3 Registration/invoice UI | multiple registrations, draft lifecycle | domain review | validation/state checks |
| 4 Excel | map, preview, errors, templates | file-safety design | parser/injection tests |
| 5 Backend/database | modular API, Postgres/Prisma, multi-currency money types, locale model | API/ERD | migration/integration tests, exact-decimal money tests |
| 6 Auth/tenancy | sessions, grants, RBAC + ABAC attributes | threat model | cross-tenant denial, scope/attribute tests |
| 7 Saudi engine | pack, deterministic XML/rules | current ZATCA artifacts | versioned fixtures, SDK validation |
| 8 ZATCA sandbox | onboarding/submission | authorized credentials | sanitized evidence/reconciliation |
| 9 Security/compliance | privacy, pen test, operations, audit trail | production design | signoffs/restore drill |
| 10 Saudi pilot | limited cohort/support | previous gates | owner-approved exit |
| 11 AI/automation | gateway, read/draft tiers, then execute-with-approval, workflows | consent/evaluation | safety/isolation/approvals, deterministic-calculation boundary |
| 12 WhatsApp | official provider/templates | consent/provider | opt-out/idempotency/audit |
| 13 Egypt | separate invoice/receipt pack | current ETA artifacts | country launch gate, sandbox/local review |
| 14 Accounting/ERP | ledger, sales, purchases, inventory, multi-currency reporting | finance domain | reconciliation/posting controls |
| 15 Industry packs | prioritized verticals composing with Country Packs | customer evidence | pack-specific acceptance, country × industry tests |
| 16 Global | new jurisdiction packs, additional languages/currencies | market/legal review | independent country launch gate per country |
| 17 Ecosystem | public API, signed webhooks, integrations, developer portal, then app marketplace | stable production core, review process | sandbox/developer pilot, scope and abuse controls, marketplace review evidence |
| 18 Enterprise | SSO (SAML/OIDC), SCIM, custom roles, audit export, data-residency cells | identity provider, regional operations | SSO/SCIM and ABAC evidence, residency verification, contracted SLA/support |
| 19 Global scale | regional operations, localization pipeline, per-country support | phases 16–18 evidence | per-region operational readiness, claims review |
| 20 Platform maturity | SDKs, partner program, advanced automation | ecosystem adoption | partner/support metrics, deprecation policy honored |

## Scaling gates (design only, not built)

Architecture, capacity assumptions, load-test targets, SLOs, and failure
modes are in `docs/32-GLOBAL-PLATFORM.md` ("Scaling architecture"). Current
state remains the static preview; no hosting is purchased and no scale is
claimed until a gate's evidence exists. Cohort caps are hard: SANDI is not
onboarded beyond its tested envelope.

| Gate | Placement | Exit evidence |
|---|---|---|
| S1 | Phases 5–6, 9–10, before the Saudi pilot cohort (Horizon B) | Stateless API replicas behind a balancer, transaction-mode connection pooling, transactional outbox + Redis/BullMQ queues (submission, Excel, PDF/OCR, notifications) with idempotency, bounded retry, and dead-letter handling; per-office quotas/rate limits; tenant-isolation tests; load test at 10× pilot cohort; backup restore drill; observability, alerts, and runbooks live |
| S2 | Horizon C, before Saudi commercial launch | Load test at 2× the ~100-office envelope including month-end peak and authority-degradation (mock) scenarios; fairness/noisy-neighbor test; SLO dashboards with burn-rate alerts; DR drill meeting the draft RPO/RTO in `docs/32-GLOBAL-PLATFORM.md`; cost-per-office measured |
| S3 | Before onboarding beyond ~100 offices toward the 1,000-office envelope | Month-end load test at 2× the 1,000-office capacity table passes; read-replica reporting proven under load; partitioning trigger review (adopt monthly range partitioning on append-heavy tables if size/vacuum thresholds are met); storage lifecycle/tiering active; capacity assumptions re-measured from production |
| S4 | Phases 18–19, enterprise/residency and regional scale (Horizons F/H) | Deployment-cell isolation and tenant-to-cell pinning proven; per-cell load/DR evidence; service extraction only where a measured trigger in `docs/32-GLOBAL-PLATFORM.md` has fired |

Phase placement notes: Phase 5 builds the pooling/index/outbox foundations
(partition-ready keys, tenant-leading indexes); Phase 6 adds quotas and
rate limits beside authorization; Phase 9 proves observability, backups,
and restore; Phase 10 runs the pilot inside the S1-tested cohort cap.
Hosting is purchased against S1/S2 evidence on portable components
(containers, PostgreSQL, Redis/BullMQ, S3-compatible storage), not
speculatively for the 1,000-office envelope.

## Mighty ideas mapped to phases (planned, not built)

Prioritized in `docs/32-GLOBAL-PLATFORM.md` ("Prioritized mighty ideas"),
which is the source of truth for why each idea differentiates, its
dependencies, and its honest gate. This table only places each idea in the
phase sequence. None of these is implemented in the current static preview,
and none is marketed before its gate in `docs/32-GLOBAL-PLATFORM.md` passes.
★ marks a top differentiator. Tier 1 is designed into the Saudi pilot /
commercial foundation, Tier 2 follows backend/AI/WhatsApp gates, Tier 3 needs
accounting depth, ecosystem, or scale, and Tier 4 is long-horizon exploration.

| Idea | Tier | Horizon | Phase placement |
|---|---|---|---|
| ★ Compliance radar across all clients (expiring registrations/certificates, filing deadlines) | 1 | B–C | Data model in Phases 5–6, deadline rules with the Saudi pack in Phase 7, portfolio view proven in the Phase 10 pilot, hardened in Horizon C |
| ★ Bulk Excel smart mapping remembered per client | 1 | A concept → B | Mapping/preview UI in Phase 4; per-client remembered mapping, versioning, and audit once backend and tenancy land in Phases 5–6 |
| ★ One-click month-end close checklist per client | 1 | B–C | Checklist, evidence links, and sign-off in Phase 10 / Horizon C; deeper close items after the Phase 14 ledger |
| Document vault with expiry AI | 1 vault, 2 expiry AI | B, then G | Vault, access control, and retention in Phases 5, 6, 9; expiry extraction as an AI Draft capability in Phase 11 |
| Smart approval workflows | 1 basic, 2 smart routing | B, then G/F | Deterministic routing and segregation of duties in Phases 6 and 10; AI routing suggestions in Phase 11; enterprise ABAC depth in Phase 18 |
| ★ AI office copilot: daily briefing + rejected-invoice auto-diagnosis/fix draft | 1 deterministic digest, 2 AI | B–C, then G | Deterministic portfolio digest in Phase 10 / Horizon C; AI Read briefing then Draft fix proposals in Phase 11, never auto-resubmission |
| ★ WhatsApp invoice/document intake, OCR to draft (official WhatsApp Business API, opt-in) | 2 | After B–C and AI Draft gate | Phase 12, on the Phase 11 Draft tier and the document vault; opt-in/opt-out, provider approval, and OCR evaluation are entry conditions |
| Multi-country tax calendar | 2 | B foundation, D, H | Saudi calendar with the Phase 7 pack; Egypt added only through Phase 13 and its country launch gate; further countries in Phase 16, one gate each |
| Duplicate / fraud anomaly detection | 2 duplicate, 3 anomaly scoring | B–C, then G/H | Deterministic duplicate checks with document history in Horizon B–C; anomaly scoring in Phase 11 with Phase 14 ledger data |
| Client health score | 2–3 | C, G, H | Transparent factors from radar/close/document data in Phase 10 / Horizon C; AI explanation in Phase 11; payment factors after Phase 14 |
| Cashflow forecast + late-payment risk | 3 | H, G | Phase 14 receivables/payables and multi-currency reporting first; deterministic forecast with uncertainty ranges, AI explanation under Phase 11 rules |
| Arabic voice commands | 3 | G | Phase 11 after the Draft tier, Read/Draft commands first, on-screen confirmation before any state change |
| Offline POS sync | 3 | H | Phases 14–15 domain and industry work plus Phase 17 integration patterns; per-country pack review of permitted offline issuance before any claim |
| Open API / webhooks / app marketplace | 3 | E | Phase 17: public API and signed webhooks with developer sandbox first, marketplace only after API stability and app review |
| Industry packs | 3 | H | Phase 15, each vertical gated on pilot evidence and country × industry combination tests |
| Anonymized benchmarking (consent/privacy) | 4 | H | Phases 19–20 exploration only, after explicit opt-in consent, privacy review, and a consented dataset large enough to prevent re-identification |

Tier 1 placement means the Saudi pilot's data model and workflows are
designed so these ideas can be built without rework; it is not a promise
that each one ships in the pilot. A ★ idea in Tier 2 is sequenced by its
dependencies (backend, AI tier, WhatsApp provider), not demoted in
importance. Tracks E–G parallelism rules above still apply: no mighty idea
delays or weakens the Saudi-first, Egypt-second country sequence, and no
idea is announced as available ahead of its gate.

Track owner, scope, dependencies, risk, tests, acceptance, and evidence in docs/26-AGENT-TASKS.md.
