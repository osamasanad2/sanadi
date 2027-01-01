# Decisions and open questions

## Accepted
- Modular monolith; isolated country adapters and industry modules.
- Global platform direction (`docs/32-GLOBAL-PLATFORM.md`): multi-country/multi-currency/multi-language core, Country and Industry Packs, public API/webhooks/integrations/marketplace/developer portal, enterprise SSO/audit/RBAC-ABAC/data residency, and AI read/draft/execute-with-approval tiers with no LLM tax or money math. Each capability is marketed only after its roadmap gate passes.
- Saudi e-invoicing office is the first commercial product; Egypt is second and separately researched; further countries enter one at a time through the country launch gate, with no promised country list or dates.
- Multiple entities/branches/registrations/profiles; tax IDs do not belong to users or office accounts.
- Static Next export for preview; Arabic default, English available, demo data synthetic.
- No live government integration, production AI, messaging, or approval claim.
See docs/adr/.

## Product questions
Who pays: office, client, both? How are client grants established and evidenced? What delegated authority evidence is required per workflow? What pilot pricing/support? Who can approve submissions? Which industries are in first paid cohort? Which country follows Egypt, judged by the launch-gate criteria rather than announced in advance? Marketplace revenue share, app review liability, and developer support model? Enterprise packaging: which SSO/residency/audit features are plan-gated, and in which regions will residency actually be operated first?

## Technical questions
Identity/session provider (including SAML/OIDC SSO and SCIM), storage/key service, RLS scope, ABAC policy model, residency cell design, retention/deletion, telemetry provider, base-path strategy, production SLO/backup targets, public API credential model (OAuth 2.0 vs API keys per use case), webhook signing/replay design, FX rate source, and localization pipeline/translation review process.

## Compliance questions
Which current ZATCA artifacts apply to each profile and what are onboarding/credential prerequisites? Which ETA document/receipt versions and signature lifecycle are current? Which privacy/retention/cross-border rules apply to actual operations?

Answer with owner/evidence; architecture/security changes need ADR. Regulatory updates update Country Pack sources and fixtures.
