# Security policy

SANDI is an early static preview and does not accept production data. No private vulnerability reporting endpoint is configured in this workspace; once established, report issues privately to the repository owner without public exploit details or sensitive data.

## Current boundary
The preview has no authentication, API, database, third-party exchange, AI provider, or government connection. Its records must be synthetic. Do not use it to store real invoices, identifiers, personal data, credentials, or certificates.

## Planned controls
Before production: threat modeling; tenant-scoped authorization; secure sessions and MFA readiness; input/file validation; managed secrets; encryption; audit; backups and restore drills; monitoring; retention/deletion procedures; dependency review; and independent security/privacy review. A frontend role selector is not authorization.

Track remediation with owner, severity, affected versions, mitigation, and release note. Revoke an exposed credential immediately; never commit secrets.
