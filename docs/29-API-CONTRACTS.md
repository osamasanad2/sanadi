# API contracts (planned)

## Conventions
Versioned REST under /api/v1, JSON, UUID IDs, UTC ISO timestamps, cursor pagination, idempotency for submissions/imports/external actions. OpenAPI is source of truth. Errors expose stable code, safe message, request ID, field issues, retryability; never secrets.

## Resources
GET /workspaces/{workspaceId}/clients
GET /workspaces/{workspaceId}/clients/{clientId}
POST /workspaces/{workspaceId}/clients/{clientId}/tax-registrations
GET /workspaces/{workspaceId}/invoices?status=&cursor=
POST /workspaces/{workspaceId}/invoices
POST /workspaces/{workspaceId}/invoices/{invoiceId}/submission-attempts
POST /workspaces/{workspaceId}/imports/preview
GET /workspaces/{workspaceId}/tasks

## Authorization and DTOs
Verify authenticated actor, membership, service grant, entity/branch scope, and action each request. IDs do not grant access. Planned DTOs include InvoiceDraftInput, TaxRegistrationCreateInput, ImportColumnMappingInput, SubmissionRequest, ValidationIssue, and PaginatedResult<T>.

## Errors/versioning
400 invalid, 401 unauthenticated, 403 forbidden, scoped 404, 409 state/idempotency conflict, 413 limit, 429 throttled, 5xx unavailable. Evolve compatibly; document deprecation for breaking changes.
