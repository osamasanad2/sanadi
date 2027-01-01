# Multi-tenant architecture

An office is a service-provider tenant. Client businesses are distinct organizations linked by explicit service relationships/grants that define service, resource scope, dates, assigned staff, and status. A user may belong to multiple workspaces. Membership is not ownership or government delegation.

Authorization is deny-by-default RBAC plus resource scope. Resolve actor, workspace, relationship, assigned client, entity, branch, and action. Enforce on every API/job. Frontend hiding is usability only.

Isolation layers: tenant keys, scoped repository methods, transaction context, optional RLS, tenant-aware object paths/signed URLs, caches, queues, and redacted logs. Test guessed IDs and cross-tenant references. Invite → accept → assign → grant scope → review → revoke/expire. Audit privileged changes.

Acceptance: cross-tenant reads/writes fail; worker scope is verified; support access is time-bound and audited.
