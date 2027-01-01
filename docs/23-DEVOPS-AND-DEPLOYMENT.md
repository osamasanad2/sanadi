# DevOps and deployment

## Static preview
Next output export creates out/ for GitHub Pages. CI installs via frozen pnpm lock, runs lint/typecheck/tests/build, uploads a Pages artifact, then deploys with limited Pages permissions. Derive repository base path in CI; custom domain uses root. Never publish secrets or customer data.

## Future production
Add API/worker containers when backend begins, managed PostgreSQL, Redis/BullMQ, private object store, secret/key service, TLS, backups, observability, alerts, and staged environments. Avoid Kubernetes until operational needs justify it.

## Workflow
~~~mermaid
flowchart LR
  PR[Pull request] --> CI[Lint, typecheck, tests, export]
  CI --> Review[Human review]
  Review --> Main[Merge to main]
  Main --> Artifact[Pages artifact]
  Artifact --> Deploy[GitHub Pages]
  Deploy --> Verify[Smoke check and release note]
~~~

Scaling, capacity assumptions, load-test targets, SLOs, backups/DR
(RPO/RTO), feature flags, and cost controls are designed in
`docs/32-GLOBAL-PLATFORM.md` ("Scaling architecture"); cohort gates S1–S4
are in `docs/27-DEVELOPMENT-ROADMAP.md`. No hosting is purchased until the
S1/S2 evidence exists, and components stay portable (containers,
PostgreSQL, Redis/BullMQ, S3-compatible storage) to avoid vendor lock-in.

Structured correlation IDs, redacted logs, traces/metrics, health checks, job outcomes, audit lookup, and incident runbooks are required before production. The connected GitHub App can write to the user-created public osamasanad2/sanadi repository. Local gh credentials are invalid and local Git metadata is unavailable, so remote writes use the connected app and Pages is pending a real workflow run.
