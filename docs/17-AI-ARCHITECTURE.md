# AI architecture

## Components
A provider-neutral gateway handles model policy, budget, and telemetry. Permission-filtered retrieval may later use PostgreSQL/pgvector. OCR extraction is separate and returns confidence/source spans. Typed allowlisted tools enforce tenant scope. The preview assistant uses examples only and says it is disconnected.

## Capabilities
Business briefing, accounting explanations, anomaly hints, draft entries, document extraction drafts, sales drafts, workflow suggestions. Human review and deterministic validation precede financial/external actions.

## Safety and data
Use lawful, consent-appropriate data; minimize prompts; redact secrets; isolate tenants; bound retention; record model/version/tool/actor/approval/outcome. Do not use LLM for tax or money calculations. Cite source records and label uncertainty. Read, draft, and approved execute are separate permissions.

## Evaluation
Use synthetic and consented datasets. Test prompt injection, cross-tenant leakage, false citations, tool misuse, Arabic/English quality, and provider outage fallbacks.


## AI agent workflow
~~~mermaid
flowchart LR
  User[User request] --> Auth[Permission and tenant check]
  Auth --> Retrieve[Scoped retrieval]
  Retrieve --> Draft[Answer or draft with sources]
  Draft --> Review[Human review]
  Review -->|approve| Validate[Deterministic domain validation]
  Validate --> Tool[Allowlisted tool]
  Tool --> Audit[Audit event and result]
  Review -->|reject| Stop[No action]
~~~
