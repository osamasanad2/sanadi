# Changelog

All notable changes are recorded here. Project is pre-release.

## Unreleased
- Added the implementation-ready backend foundation under `backend/` without purchasing hosting: OpenAPI 3.1 contract, Prisma/PostgreSQL schema and initial migration (tenant hierarchy, many tax registrations per legal entity, composite tenant foreign keys, row-level security, append-only audit/attempts/responses), and a unit-tested framework-agnostic core for deny-by-default RBAC/service grants, exact money, idempotency, queue retry/dead-letter/fair queueing, transactional outbox, and invoice lifecycle transitions. Nothing is deployed; no login, real data, or ZATCA/ETA connection exists or is claimed.
- Documented the global platform direction in `docs/32-GLOBAL-PLATFORM.md`: multi-country/multi-currency/multi-language core, Country and Industry Packs, ecosystem (public API, webhooks, integrations, app marketplace, developer portal), enterprise controls (SSO, audit, RBAC/ABAC, data residency), AI read/draft/execute-with-approval tiers with no LLM tax math, and a phased rollout with per-country launch gates. Saudi e-invoicing office remains the first commercial product and Egypt second; the preview is still static with synthetic/mock data and no ZATCA/ETA connection or compliance claim.
- Updated the roadmap with horizons A–H, exit gates, and ecosystem/enterprise/global phases; aligned overview, vision, target markets, decisions, and README with the global direction.
- Established SANDI product, architecture, compliance research, agent, security, and delivery documentation.
- Began an Arabic-first static office workspace preview with synthetic data.
- No live backend, government integration, AI service, or messaging integration is available.
