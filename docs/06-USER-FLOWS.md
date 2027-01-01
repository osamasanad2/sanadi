# User flows

## Office onboarding
~~~mermaid
flowchart TD
  A[Create office] --> B[Set details]
  B --> C[Invite staff and roles]
  C --> D[Create or link client business]
  D --> E[Add entity, branches, registrations]
  E --> F[Assign staff]
  F --> G[Review onboarding checklist]
~~~

## Invoice lifecycle
~~~mermaid
flowchart LR
  A[Source or spreadsheet] --> B[Draft]
  B --> C[Deterministic validation]
  C -->|issues| D[Correct and review]
  D --> C
  C -->|ready| E[Country adapter gate]
  E --> F[Authorized submission job]
  F --> G[Pending response]
  G -->|accepted / reported / cleared| H[Archive response and audit]
  G -->|rejected / unknown| I[Resolve or reconcile]
~~~

## Import
Select → inspect type/size → map columns → preview → validate rows → show warnings/errors → confirm draft import → record result. Static preview keeps files local and ephemeral.

## AI
Ask → permission-filtered retrieval → answer with source/uncertainty → optionally draft → human review → reauthorize and approve → constrained tool action → audit. Mock assistant has no connected model.


## Office to client workflow
~~~mermaid
sequenceDiagram
  actor Owner as Office owner
  participant Office as SANDI office
  participant Staff as Assigned staff
  participant Client as Client organization
  Owner->>Office: Create workspace and client service relationship
  Owner->>Office: Define staff role and client scope
  Office->>Client: Record group, entities, branches and registrations
  Office->>Staff: Assign client and onboarding tasks
  Staff->>Client: Review source documents and profile status
  Staff->>Office: Record review outcome and audit event
~~~
