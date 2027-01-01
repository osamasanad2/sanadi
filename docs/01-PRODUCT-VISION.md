# Product vision

## Purpose
SANDI helps service offices and growing businesses coordinate financial operations, compliant documents, and decisions in a trustworthy workspace. E-invoicing is the first adoption wedge — Saudi e-invoicing offices first, Egypt second — and the direction is a global platform: multi-country/multi-currency/multi-language core, Country and Industry Packs, accounting and ERP workflows, reporting, a public ecosystem (API, webhooks, integrations, marketplace, developer portal), enterprise controls (SSO, audit, RBAC/ABAC, data residency), and governed AI. See `docs/32-GLOBAL-PLATFORM.md`. This is direction, not current state: today SANDI is a static preview with synthetic/mock data and no authority, backend, or AI connection.

## Promise
An office can see which clients need attention, assign work, prepare and track documents, and preserve a durable history across organizations and registrations. A client can understand its own entities, branches, delegated access, documents, and integration state.

## Principles
1. Keep business group, legal entity, branch, registration, profile, and EGS identity distinct.
2. Make status and next action visible; audit consequential changes.
3. Isolate, version, and source country rules.
4. Start with a modular monolith and clear module contracts.
5. Make Arabic/RTL first-class alongside English/LTR, and design locale, currency, and calendar handling for additional languages and currencies from the start.
6. AI works in read / draft / execute-with-approval tiers; consequential actions require policy and human approval, and tax/money math is always deterministic code, never an LLM.
7. Label previews and mocks honestly; market a country, industry, ecosystem, or enterprise capability only after its gate evidence exists.
8. Expand one country and one industry at a time; packs compose, and industry convenience never overrides country tax rules.

## Measures
Pilot measures: onboarding completion, clients covered per office, batch preparation time, invoice outcome visibility, and age of unresolved work. Establish baselines with pilot offices.

## Non-goals
Out of scope for the first release (and until their gates pass): additional countries beyond the Saudi-first/Egypt-second sequence, all ERP industries at once, public API/marketplace, enterprise SSO/residency claims, automatic accounting posting, unreviewed AI actions, legal advice, and any authority approval/accreditation claim. Global expansion is the direction; simultaneous global launch is a non-goal.
