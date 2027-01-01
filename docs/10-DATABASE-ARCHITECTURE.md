# Database architecture

Use PostgreSQL, UUIDs, Prisma migrations, explicit tenant ownership, foreign keys, constraints, and transactions. Store UTC timestamps and required source timezone. Money uses integer minor units or specified decimal precision, never binary floating point.

Separate Office/Tenant, identity, membership, service relationship, business group, legal entity, branch, registration, e-invoice profile, EGS unit, invoice, lines, submission attempts, authority responses, document references, tasks, assignments, audit events, and consent. Registrations can be multiple per entity and carry country, effective interval, status, and source history.

Every tenant-owned record is scoped. Application authorization is required; PostgreSQL RLS may add defense in depth with transaction-local context, including for worker connections. Keep audit/submission records append-only. Define retention, deletion, legal hold, backup, and recovery before production.

Acceptance: ERD and migrations agree; isolation tests cover access; amounts round-trip exactly; PII access is logged.
