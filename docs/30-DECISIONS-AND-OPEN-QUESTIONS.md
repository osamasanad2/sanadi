# Decisions and open questions

## Accepted
- Modular monolith; isolated country adapters and industry modules.
- Saudi office workflow first; Egypt separately researched.
- Multiple entities/branches/registrations/profiles; tax IDs do not belong to users or office accounts.
- Static Next export for preview; Arabic default, English available, demo data synthetic.
- No live government integration, production AI, messaging, or approval claim.
See docs/adr/.

## Product questions
Who pays: office, client, both? How are client grants established and evidenced? What delegated authority evidence is required per workflow? What pilot pricing/support? Who can approve submissions? Which industries are in first paid cohort?

## Technical questions
Identity/session provider, storage/key service, RLS scope, residency, retention/deletion, telemetry provider, base-path strategy, production SLO/backup targets.

## Compliance questions
Which current ZATCA artifacts apply to each profile and what are onboarding/credential prerequisites? Which ETA document/receipt versions and signature lifecycle are current? Which privacy/retention/cross-border rules apply to actual operations?

Answer with owner/evidence; architecture/security changes need ADR. Regulatory updates update Country Pack sources and fixtures.
