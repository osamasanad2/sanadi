# Database entity relationship

~~~mermaid
erDiagram
  TENANT ||--o{ USER_MEMBERSHIP : includes
  TENANT ||--o{ SERVICE_RELATIONSHIP : offers
  BUSINESS_GROUP ||--o{ LEGAL_ENTITY : contains
  LEGAL_ENTITY ||--o{ BRANCH : has
  LEGAL_ENTITY ||--o{ TAX_REGISTRATION : owns
  TAX_REGISTRATION ||--o{ EINVOICE_PROFILE : configures
  EINVOICE_PROFILE ||--o{ EGS_UNIT : may_use
  LEGAL_ENTITY ||--o{ INVOICE : issues
  BRANCH ||--o{ INVOICE : originates
  INVOICE ||--o{ INVOICE_LINE : contains
  INVOICE ||--o{ SUBMISSION_ATTEMPT : submits
  SUBMISSION_ATTEMPT ||--o{ AUTHORITY_RESPONSE : receives
  TENANT ||--o{ AUDIT_EVENT : records
~~~

Tenant is the office; client entities connect through explicit service relationship/grants. User identity differs from tenant membership. Registration is multiple per entity with jurisdiction, authority, type, effective interval, status, source history. Profiles link registrations; EGS units exist where pack needs them.

Invoices use immutable snapshots and exact money. Attempts/responses are append-only. Document records reference private storage. Every tenant-owned relation is scoped. This conceptual ERD is not a migration schema.
