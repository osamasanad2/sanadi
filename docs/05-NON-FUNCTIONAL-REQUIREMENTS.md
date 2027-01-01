# Non-functional requirements

## Reliability
Static preview should be cacheable. Production availability, data loss, latency, and recovery targets need owner agreement. Submission jobs must be idempotent and retryable only under explicit policy.

## Security and privacy
Least privilege, tenant-scoped authorization, secure sessions, MFA readiness, audit, encryption, managed secrets, minimization, retention/deletion, tested backups, and dependency monitoring. RLS is defense in depth. The preview must not contain production data.

## Accessibility and localization
Target WCAG 2.2 AA as an engineering goal. Support keyboard access, labels, focus, contrast, and useful errors. Arabic and English need dictionaries and locale-aware dates, numbers, and currency. Direction follows locale.

## Maintainability
Modular monolith, strict typing, adapters, ADRs, and compliance source/version tracking. Add observability before integrations.

## Unknowns
Data residency, Saudi PDPL and Egyptian privacy applicability, record retention, and security controls need qualified review for the actual operating model. This document is not legal advice.
