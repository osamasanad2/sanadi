# SANDI | سندي

SANDI is a multi-tenant business and financial management platform designed to expand globally (multi-country, multi-currency, multi-language; Country/Industry Packs, public ecosystem, enterprise controls, governed AI — see `docs/32-GLOBAL-PLATFORM.md`). Its first commercial product is an office workspace for Saudi e-invoicing service providers managing multiple client organizations; Egypt is second, and further countries pass a per-country launch gate. This repository starts with a static, synthetic/mock-data frontend preview and architecture documentation; it is not a tax integration, accounting system, or production SaaS yet, and it makes no ZATCA/ETA compliance or approval claim.

## Current status (2027-01-02)

- **Live preview:** https://osamasanad2.github.io/sanadi/ — Horizon A
  (roadmap phases 0–4) is complete and published: repository/docs foundation,
  frontend shell with Arabic RTL default + English, dashboard/clients,
  tax-registration and invoice UI, and browser Excel import, all on synthetic
  data with the owner-approved SANDI logo.
- **Platform wave (frontend/product first):** compliance radar for
  registrations/authorizations/deadlines, smart Excel column-mapping memory
  per establishment (browser-local), month-end close checklists, draft-only
  AI office assistant UI, client health scores, synthetic cashflow/late-risk,
  duplicate/anomaly flags, reports explorer, local invoice workflow actions,
  and team/settings polish. All synthetic/local; no execution or ZATCA claim.
- **AI ecosystem wave (frontend/product):** conversational setup draft,
  synthetic document-intake draft, deeper draft-only AI command surfaces,
  app marketplace/integrations catalog, partner/agent portal preview, and
  pricing/plans preview. Original SANDI implementation informed only by
  general market ideas; no competitor code/design/trademark, connected AI,
  real OCR, checkout, partner agreement, backend, or ZATCA claim.
- **Sector modules wave (frontend/product):** tailored `/sectors/` hub plus
  POS cashier, restaurant tables/orders, grocery inventory/barcodes,
  hospital/clinic appointments/departments/insurance claims, pharmacy
  batch expiry/FEFO, contracting projects/progress claims, and education
  fees/installments. Onboarding sector recommends and surfaces the relevant
  modules first; all records/actions are synthetic and browser-local, with
  no real sale, stock, patient, claim, payment, backend, or authority claim.
- **Backend last (owner direction):** phases 5–6 (backend/database,
  auth/tenancy) come after the platform/product wave. The
  implementation-ready foundation remains in-repo under `backend/` (OpenAPI
  contract, Prisma/PostgreSQL schema + initial migration with tenant
  isolation/RLS, tested RBAC/idempotency/queue core; see
  `docs/34-BACKEND-IMPLEMENTATION-READY.md`). No server is deployed and no
  hosting is purchased yet — activation waits on the owner's
  hosting/provider, budget, pilot-office, and data-residency decisions.
- **After that:** Saudi engine + ZATCA sandbox (phases 7–8, official sources
  only), security/compliance (9), Saudi pilot (10), then AI/WhatsApp (11–12),
  Egypt pack (13), accounting/ERP and industry/global expansion (14–20).
  See `docs/27-DEVELOPMENT-ROADMAP.md` for gates; nothing beyond the preview
  is implemented or claimed.

## Local development
Requirements: Node.js 20.9 or later and pnpm 12.26.0. Use maintained Node.js 24 LTS for development and CI; the inspected workstation currently has Node 20.20.2, which meets Next.js minimum but is out of Node.js support.
~~~sh
pnpm install
pnpm dev
~~~
Open http://localhost:3000. Arabic is the default; English is available. No government or messaging service is connected.

## Checks and static preview
~~~sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
~~~
The Next.js static export is written to out/. The GitHub Pages workflow derives a project base path from the repository name; a custom domain uses root. See docs/23-DEVOPS-AND-DEPLOYMENT.md and docs/24-GITHUB-WORKFLOW.md.

## Project docs
Start with docs/00-PROJECT-OVERVIEW.md, docs/32-GLOBAL-PLATFORM.md (global strategy, packs, ecosystem, enterprise, AI tiers, rollout gates), docs/27-DEVELOPMENT-ROADMAP.md, docs/02-PRODUCT-REQUIREMENTS-PRD.md, docs/08-FRONTEND-ARCHITECTURE.md, and docs/30-DECISIONS-AND-OPEN-QUESTIONS.md. Agent role briefs are in agents/ and task prompts in prompts/.

## Boundaries
Static preview only: no login, persistence, real customer data, backend, government submission, connected AI, or WhatsApp. Country requirements must be revalidated from official material before implementation. A successful ZATCA SDK validation is not approval or accreditation. See LICENSE_DECISION.md.
