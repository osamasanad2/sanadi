# Release and changelog policy

No production release has been issued. Initial milestone is static preview with synthetic data.

Use semantic versioning when an externally usable release begins. Until then, label milestones pre-release and link commit evidence. Group notes into added, changed, fixed, security, and known limitations.

Release gate: scope/owner review; lint, typecheck, tests, build/export; inspect assets/locales; review security/regulatory claims; verify artifact and smoke test; rollback plan; release owner approval. Static export does not certify tax compliance or security.

Each release records date, commit, behavior, migration impact, evidence, known issues, and country-pack version changes. No PII or secrets in logs/notes.
