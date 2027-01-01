# E-invoicing engine

## Domain boundary
The common engine represents invoice intent and lifecycle, not government APIs. It owns draft, validation, immutable issued snapshot, adjustment references, duplicate keys, rendering input, and submission attempts.

## Lifecycle
~~~mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Validating
  Validating --> Draft: issues
  Validating --> Ready
  Ready --> Queued
  Queued --> Submitted
  Submitted --> Pending
  Pending --> Accepted
  Pending --> Rejected
  Pending --> Unknown
  Unknown --> Reconciled
  Accepted --> Adjusted: credit or debit note
~~~

Normalize issuer, recipient, lines, totals, currency, tax categories, references, and document kind. Use exact arithmetic and deterministic rules from reviewed packs; never ask an LLM for totals. Adapter creates XML/QR/signature artifacts, submits, and normalizes authority response.

Use idempotency, append-only attempts, strict state transitions, reconciliation for unknown outcomes, safe retry policy, and preserved responses. PDF renders from immutable snapshot. Search and bulk operations stay permission-scoped.

Acceptance: duplicate rules documented, arithmetic exact, adjustments reference source, invalid states blocked, retries do not duplicate effects.
