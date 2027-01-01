# Global platform strategy

## Status and honest sequencing

SANDI is designed to become a professional, global business software platform:
multi-country, multi-currency, and multi-language, with country and industry
packs, a public ecosystem, enterprise controls, and governed AI. That is the
architecture and product direction, not the current state.

Current state: a static preview with synthetic/mock data. There is no live
backend, login, persistence, public API, marketplace, enterprise identity, or
connected AI in this repository, and no connection to ZATCA, Egypt's ETA, or
any other authority. Nothing in this document is a claim of tax compliance,
authority approval or accreditation, or production readiness in any country.

Sequencing is deliberately narrow:

1. **First commercial product:** SANDI E-Invoicing Office for Saudi
   accounting/business service providers managing many client organizations.
2. **Second country:** Egypt, as an independent Country Pack with its own
   research, fixtures, and readiness gate (see
   `docs/14-EGYPT-ETA-INTEGRATION.md`). Saudi rules, lifecycles, and evidence
   are never reused as Egyptian ones, or vice versa.
3. **Global expansion:** one country at a time through the repeatable country
   launch gate below. "Global" describes the core design; it does not mean
   simultaneous launch, a promised country list, or promised dates. Expansion
   is gated on evidence, not on a calendar.

Related documents: overview (`docs/00-PROJECT-OVERVIEW.md`), vision
(`docs/01-PRODUCT-VISION.md`), markets (`docs/03-TARGET-MARKETS-AND-USERS.md`),
backend (`docs/09-BACKEND-ARCHITECTURE.md`), database
(`docs/10-DATABASE-ARCHITECTURE.md`), multi-tenancy
(`docs/11-MULTI-TENANT-ARCHITECTURE.md`), deployment
(`docs/23-DEVOPS-AND-DEPLOYMENT.md`), Country Packs
(`docs/12-COUNTRY-PACKS-ARCHITECTURE.md`), AI (`docs/17-AI-ARCHITECTURE.md`,
`docs/18-AI-AGENTS-AND-TOOLS.md`), security (`docs/21-SECURITY-AND-PRIVACY.md`),
API contracts (`docs/29-API-CONTRACTS.md`), roadmap
(`docs/27-DEVELOPMENT-ROADMAP.md`), and open decisions
(`docs/30-DECISIONS-AND-OPEN-QUESTIONS.md`).

## Platform shape

```mermaid
flowchart TB
  Core[Jurisdiction-neutral core<br/>organizations, entities, branches,<br/>registrations, documents, tasks,<br/>approvals, audit]
  CP[Country Packs<br/>versioned, sourced, effective-dated]
  IP[Industry Packs<br/>workflows, templates, terminology]
  Eco[Ecosystem<br/>public API, webhooks, integrations,<br/>marketplace, developer portal]
  Ent[Enterprise<br/>SSO, RBAC/ABAC, audit, residency]
  AI[AI platform<br/>read / draft / execute-with-approval]
  Core --- CP
  Core --- IP
  Core --- Eco
  Core --- Ent
  Core --- AI
  CP -. future authorized adapter only .-> Auth[Tax / government authority]
```

The core owns concepts that do not change by jurisdiction: business groups,
legal entities, branches, tax registrations, service relationships and grants,
document lifecycle, tasks, approvals, notifications, and audit. Anything that
varies by law, authority protocol, language convention, or industry practice
belongs in a pack or adapter, never as country conditionals scattered through
core or UI code (ADR 0001).

## Multi-country, multi-currency, multi-language

### Multi-country

- A business group may contain legal entities in different countries. Each
  entity, branch, registration, and e-invoicing profile is scoped to exactly
  one jurisdiction; tax identifiers belong to registrations, never to a user
  or office account.
- Document rules are selected by jurisdiction, registration/profile, and
  effective date, and the selected Country Pack ID/version is persisted with
  the document. Unknown, expired, or unreviewed rules block submission and
  create review work instead of guessing.
- There is no silent cross-country equivalence: similar-looking fields,
  statuses, or tax treatments in two packs are distinct until each pack's own
  official sources say otherwise.

### Multi-currency

- Amounts carry an ISO 4217 currency code and are stored as exact decimal /
  integer minor units with per-currency precision — never binary floats.
- Transaction currency, entity functional currency, and reporting currency
  are separate concepts. Exchange rates record source and date, are frozen on
  posted/issued documents, and are applied by deterministic code with explicit
  rounding rules from the applicable pack.
- Currency display follows the viewer's locale; the stored amount and
  currency never change because of display formatting.

### Multi-language

- Locales use BCP 47 tags; Arabic (RTL) is the current default and English
  (LTR) is available in the preview. Further languages are added per market
  need, with direction, pluralization, and date/number/currency formatting
  driven by locale, not hard-coded per screen.
- Locale precedence (user → workspace → entity → platform default), calendar
  display options, and country/industry terminology glossaries are designed
  per pack. Translations of tax or legal terminology require qualified review
  and a recorded review status; unreviewed machine translation is labelled as
  such and never used for authority-facing text.
- A new language is a localization release with its own QA (RTL/LTR layout,
  narrow screens, keyboard access), not a dictionary file dropped in silently.

## Country Packs

A Country Pack is the unit of jurisdiction support (detail:
`docs/12-COUNTRY-PACKS-ARCHITECTURE.md`). Each pack is versioned and
effective-dated and contains, as applicable to that country: supported
document types, schema/field metadata, deterministic validation rules,
numbering and formatting, tax-treatment references, signing/QR workflow,
authority transport adapter contract, language/terminology, currency and
calendar conventions, and retention references.

Pack lifecycle: `draft → reviewed → active → superseded / withdrawn`. Every
rule traces to a dated official source; changes require compliance review,
versioned fixtures, migration-impact assessment, and an ADR when architecture
changes. A pack existing in the codebase is not evidence of approval,
accreditation, or legal correctness — only its reviewed sources, fixtures,
sandbox/authority evidence, and sign-off are.

## Industry Packs

An Industry Pack adapts SANDI to a vertical without forking the core:
terminology, roles and approval patterns, document templates, workflow and
task templates, dashboards/KPIs, data-import mappings, and recommended
integrations. Candidate verticals (for example professional services, trade
and retail, construction, logistics, healthcare) are illustrative only;
prioritization requires pilot/customer evidence, and no vertical is promised
until it has its own acceptance criteria.

Composition rules:

- Industry Packs compose with Country Packs; they may add workflow and
  presentation, but they can never override, relax, or reinterpret a Country
  Pack's tax or authority rules.
- Every supported country × industry combination is tested as a combination
  (terminology, templates, validation, permissions), not assumed to work
  because each pack works alone.
- The first "industry" is the accounting/business-service office itself; the
  Saudi e-invoicing office workflow is the reference pack other verticals are
  measured against.

## Platform ecosystem (planned, not built)

The ecosystem opens only after the core product and its API are stable in
production use. Until then these are designs, and the preview exposes none of
them.

- **Public API:** versioned REST with OpenAPI as source of truth (conventions
  in `docs/29-API-CONTRACTS.md`), scoped credentials (OAuth 2.0 / API keys by
  use case), sandbox with synthetic data, cursor pagination, idempotency keys
  for submissions/imports, stable error codes, rate limits, and a published
  deprecation policy. API access is authorized per workspace, client grant,
  entity/branch, and action — an ID alone grants nothing.
- **Webhooks:** signed event deliveries (for example document status changes,
  task assignment, approval requests) with an event catalog, at-least-once
  delivery, bounded retry/backoff, replay, delivery logs, and secret rotation.
  Consumers must deduplicate; SANDI does not promise exactly-once delivery.
- **Integrations:** first-party connectors to adjacent categories (accounting/
  ERP, POS, e-commerce, banking, document storage) only where a real customer
  workflow and a supportable partner API exist. Each integration states what
  data flows, in which direction, and under whose authorization.
- **App marketplace:** third-party apps listed only after review of identity,
  requested scopes/permissions, security posture, privacy/data handling, and
  support commitments. Installs request least-privilege scopes, are revocable,
  and uninstall defines data export/deletion. Revenue share, billing, and
  liability terms are open business decisions
  (`docs/30-DECISIONS-AND-OPEN-QUESTIONS.md`), not assumed.
- **Developer portal:** API reference, guides, changelog, status, sandbox
  keys, generated SDKs, and a support channel. Portal documentation describes
  only what is actually available in the corresponding environment; sandbox
  behavior is never presented as production or authority behavior.

## Enterprise controls (planned, not built)

Enterprise capability is a gated track, not a label applied to the preview:

- **Identity:** SSO via SAML/OIDC, SCIM provisioning/deprovisioning, MFA,
  session policy, and time-bound, audited support access.
- **Authorization:** RBAC for roles plus ABAC attributes — workspace, service
  grant, client, entity/branch, country, document type, amount thresholds,
  and segregation of duties (for example preparer ≠ approver) — enforced
  server-side on every API request, job, webhook, integration, and AI tool
  call. Frontend hiding is usability only
  (`docs/11-MULTI-TENANT-ARCHITECTURE.md`).
- **Audit:** append-only audit of consequential actions (actor, workspace,
  resource, before/after where safe, approval, source: UI/API/integration/AI),
  with export for customer auditors and tamper-evidence as a design goal.
- **Data residency and privacy:** region-pinned deployment cells where a
  market or customer requires them, tenant-to-region assignment that does not
  silently move data across borders, subprocessor transparency, retention and
  legal-hold controls, backup/restore and disaster-recovery evidence, and
  per-country privacy review with qualified counsel
  (`docs/21-SECURITY-AND-PRIVACY.md`). Residency is claimed only for regions
  actually operated and verified.
- **Operations:** availability/support targets, status communication, and
  incident process agreed per plan; no enterprise SLA is implied before it is
  contracted and staffed.

## AI platform

AI is a governed layer over the same permissions and audit as every other
client (detail: `docs/17-AI-ARCHITECTURE.md`,
`docs/18-AI-AGENTS-AND-TOOLS.md`). The preview assistant is mock/example-only
and disconnected; no model is connected today.

Three permission tiers, granted separately per workspace and role:

| Tier | May do | Gate |
|---|---|---|
| Read | Answer and summarize over data the user may already see, citing source records | Tenant/permission-filtered retrieval; uncertainty labelled |
| Draft | Propose documents, entries, messages, or workflow changes as non-posting drafts | Human review; deterministic validation before anything is saved as final |
| Execute-with-approval | Call allowlisted tools that change state or contact external systems | Explicit human approval, re-authorization at execution time, idempotency, irreversible-action confirmation, full audit |

Hard rules at every tier:

- **No LLM tax or money math.** Tax, totals, currency conversion, and rounding
  are computed only by deterministic domain code / the applicable Country
  Pack. An LLM may call that calculator and quote its result with inputs and
  pack version; it never produces the number itself.
- AI never has broader access than the requesting user, never uses raw
  credentials or arbitrary SQL/network, and treats retrieved/document content
  as untrusted input (prompt-injection defense).
- Model, version, tools, actor, approval, and outcome are audited. Customer
  data use for training requires explicit agreement; evaluation covers
  cross-tenant leakage, false citations, tool misuse, and Arabic/English (and
  later locale) quality before a tier is enabled for a workspace.

## Prioritized mighty ideas (planned, not built)

None of the ideas in this section is implemented. The current repository is
still the static preview described above: there is no live backend, connected
AI, OCR, WhatsApp channel, public API, marketplace, POS sync, or authority
connection behind any of them. Mock or preview UI for a related concept (for
example Excel mapping in Phase 4 or the disconnected assistant) is not the
capability named here. Each idea is sold or marketed only after its own gate
passes, in its horizon, regardless of its priority.

Prioritization principles, in order:

1. **Office-first, not generic-ERP-first.** SANDI's wedge is an accounting /
   business-service office running many client organizations at once. Ideas
   that only make sense across a whole client portfolio outrank features a
   single-company ERP already has.
2. **Deterministic before AI.** Deadlines, totals, duplicate checks, and
   checklists are computed by domain code and Country Packs first; AI then
   summarizes, explains, or drafts on top (see the AI hard rules above).
3. **Draft before execute.** Anything AI- or OCR-produced lands as a
   reviewable draft; submission, posting, messaging a client, or contacting
   an authority always needs the approval tier for that action.
4. **Country Pack before claim.** Any deadline, rejection reason, filing, or
   issuance rule comes from the reviewed, effective-dated pack for that
   country; no rule is inferred from another country.
5. **Consent before channel or comparison.** WhatsApp contact, voice data,
   and benchmarking each need their own explicit consent and opt-out.

Priority means build sequence, not importance: **Tier 1** is designed into
the Saudi pilot / commercial foundation, **Tier 2** follows once backend, AI,
or WhatsApp gates pass, **Tier 3** needs accounting depth, ecosystem, or
scale, and **Tier 4** is a long-horizon exploration. **★ marks a top
differentiator** — an idea that, if gated and shipped well, is a reason an
office would choose SANDI over a generic ERP. Horizons (A–H) and phases refer
to the rollout table below and `docs/27-DEVELOPMENT-ROADMAP.md`. Related
detail: Excel (`docs/16-EXCEL-INTEGRATION.md`), AI
(`docs/17-AI-ARCHITECTURE.md`, `docs/18-AI-AGENTS-AND-TOOLS.md`), workflows
(`docs/19-WORKFLOW-AUTOMATION.md`), WhatsApp
(`docs/20-WHATSAPP-INTEGRATION.md`).

| Idea | Tier | Horizon / phase | Why it differentiates vs a generic ERP | Dependency | Honest gate |
|---|---|---|---|---|---|
| ★ Compliance radar across all clients — expiring registrations and certificates, filing deadlines, blocked submissions, one portfolio view with owner and due date per item | 1 | B–C / Phases 5–7, 10 | A generic ERP tracks one company's dates; an office needs every client's risk on one screen, ranked by consequence, before a deadline is missed | Backend (registrations, certificates, tasks); Country Pack (sourced, effective-dated deadline rules); no AI required for the core | Deadline rules trace to dated official sources per pack; alert accuracy checked against pilot portfolios; tenant/grant isolation tests; a date with no reviewed source is shown as unknown, never guessed |
| ★ Bulk Excel smart mapping remembered per client — column and value mapping proposed once, confirmed, then reused for that client's next files, with preview and error report | 1 | A concept, real in B / Phases 4–6 | Offices receive each client's messy spreadsheet monthly; remembering that client's mapping turns a recurring manual chore into a one-click import a generic importer does not offer | Backend (per-client mapping persistence, versioning); deterministic validation and totals; AI only as an optional mapping suggestion (Draft tier) | File-safety and formula-injection tests; preview with row-level errors before commit; remembered mapping is versioned, auditable, and editable; totals computed deterministically; no silent coercion of amounts or tax fields |
| ★ One-click month-end close checklist per client — generated checklist (documents received, invoices issued or rejected, filings due, approvals pending) with evidence links and sign-off | 1 | B–C / Phase 10, deepening in Phase 14 | A generic ERP closes one company's books; SANDI would show an office which of its many clients are actually ready to close, and what exactly blocks each one | Backend (tasks, workflows, document status); Country Pack (filing calendar); Phase 14 ledger for a deeper close | Checklist templates reviewed with pilot offices; every item links to evidence; sign-off is recorded with actor and time; not marketed as audited books, tax filing, or professional sign-off by SANDI |
| Document vault with expiry AI — client documents stored under grant-scoped access; expiry dates and document type extracted as drafts for confirmation, feeding the compliance radar | 1 vault, 2 expiry AI | B / Phases 5, 6, 9; G / Phase 11 for extraction | The vault is the office's memory across clients (registrations, certificates, contracts); expiry extraction turns stored paper into radar items instead of forgotten files | Backend (storage, encryption, retention, malware scanning); AI/OCR Draft tier for extraction; Country Pack for which documents a jurisdiction requires | Access-control and cross-tenant denial tests; retention and legal-hold behavior defined; extracted dates show confidence and need human confirmation before they drive alerts; deletion/export behavior documented |
| Smart approval workflows — amount-, client-, and document-type-based routing with segregation of duties; later, AI suggests the approver or flags an unusual request | 1 basic, 2 smart routing | B / Phases 6, 10; G / Phase 11; F / Phase 18 for enterprise depth | Offices approve on behalf of many clients under different grants; routing that understands client, grant, and threshold beats a generic single-company approval chain | Backend (RBAC/ABAC, audit); AI Read/Draft only for suggestions | Deterministic policy always wins over an AI suggestion; preparer ≠ approver enforced server-side where configured; every approval, rejection, and override audited; no approval by AI alone |
| ★ AI office copilot — daily briefing plus rejected-invoice auto-diagnosis and fix draft: a morning digest of deadlines, rejections, and blocked clients, and for each rejected invoice a plain-language cause with a proposed correction as a draft | 1 deterministic digest, 2 AI briefing and fix draft | B–C digest; G / Phase 11 for AI Read then Draft | A generic ERP reports one company's exceptions; a copilot that briefs an office across all clients and explains an authority rejection in Arabic with a ready-to-review fix is the daily habit that retains offices | Backend (portfolio data, rejection lifecycle); Country Pack (official rejection-reason mapping); AI Read tier for briefing, Draft tier for fix | Briefing cites source records and labels uncertainty; rejection causes map only to reviewed pack sources, unknown codes stay unknown; fix is a non-posting draft needing human approval; no LLM tax or money math; never auto-resubmits; per-tier AI evaluation and isolation tests pass |
| ★ WhatsApp invoice/document intake with OCR to draft — a client sends a photo or PDF to the office's official WhatsApp Business number; OCR extracts fields into a draft invoice or vault document for staff review | 2 | Phase 12, after B–C and AI Draft gate | Clients already live on WhatsApp; meeting them there, with the document landing as a structured draft in the right client's workspace, removes the chase-and-retype loop generic ERPs ignore | Backend; official WhatsApp Business API through an approved provider; OCR/AI Draft tier; document vault; Country Pack validation of the resulting draft | Official API only, no unofficial automation; explicit opt-in and opt-out per client contact; provider/template approval where required; Arabic and English OCR accuracy evaluated on representative documents; draft-only with human confirmation; media retention and privacy review; idempotent intake so a resent photo does not duplicate |
| Multi-country tax calendar — filing and registration deadlines per country, entity, and registration, feeding the radar and close checklist | 2 | B Saudi foundation; D / Phase 13 Egypt; H / Phase 16 further countries | An office with clients in Saudi Arabia and Egypt sees one calendar that still respects that each deadline comes from its own country's rules | Country Pack per country (sourced, effective-dated); backend (registrations, tasks) | Each country's dates reviewed against its own official sources with a local qualified reviewer; no cross-country inference; calendar changes are versioned and announced, never silently edited |
| Duplicate and fraud anomaly detection — deterministic duplicate checks first (same client, amount, date, reference), later anomaly scoring for unusual patterns across a client's documents | 2 duplicate, 3 anomaly scoring | B–C deterministic checks; G / Phase 11 and Phase 14 for scoring | Across many clients and staff, duplicates and quiet irregularities are an office-level risk a single-company ERP sees only partially | Backend (document history); deterministic rules; AI/statistics for scoring; Phase 14 ledger data for deeper checks | Measured precision and recall on labelled or synthetic cases plus pilot review; findings are flags for human investigation with shown reasons; never an automatic accusation, block, or client-facing claim based on a score alone |
| Client health score — a transparent, factor-based view per client (filings on time, rejections, documents outstanding, responsiveness, payment behavior where known) | 2–3 | C / Phase 10 factors, G / Phase 11 explanation, Phase 14 payment factors | An office can see which clients need attention, which are profitable to serve, and which are drifting toward non-compliance, across the whole portfolio | Backend (radar, close, document data); deterministic factor model; AI only to explain factors | Factors and weights are visible and adjustable by the office; score is an internal triage aid, never presented as a credit score or shared with third parties; missing data lowers confidence, it is not filled in by a model |
| Cashflow forecast and late-payment risk — per-client and portfolio forecast from receivables, payables, and recurring obligations, with late-payment risk flags | 3 | H / Phase 14, G / Phase 11 for explanation | Offices advising many small clients can warn a client before a cash squeeze, not after; portfolio view shows which clients share the same risk month | Backend; Phase 14 accounting (receivables/payables, multi-currency); deterministic forecast model; AI Read tier to explain | Backtested against historical data with uncertainty ranges shown; data-completeness warnings when ledgers are partial; presented as an estimate, not financial advice or a guarantee; currency conversion by deterministic code with recorded rates |
| Arabic voice commands — speak a command or query in Arabic (and later other locales) to find a client, check a deadline, or draft a document, with on-screen confirmation | 3 | G / Phase 11, after Draft tier | Arabic-first voice that understands office terminology and client names serves staff who work faster speaking than typing, where generic ERP voice is usually English-first | AI (speech recognition, intent) under the same permission tiers; backend command allowlist | Evaluated on Arabic dialects and noisy-office audio; Read and Draft commands first; every state-changing command shows a confirmation before execution; voice alone never approves an irreversible action; voice data retention disclosed and consented |
| Offline POS sync — point-of-sale documents captured offline at a branch and synchronized when connectivity returns, without duplicates | 3 | H / Phases 14–15, 17 integrations | Retail and trade clients of an office keep selling through outages while their documents still land in the office workspace reconciled | Backend (offline queue, idempotency, conflict handling); POS integration; Country Pack issuance rules per country | Per-country review of what offline issuance is actually permitted — sync design never promises authority acceptance the pack does not support; duplicate-prevention and conflict-resolution tests; device security and lost-device revocation |
| Open API, webhooks, and app marketplace — versioned public API, signed webhooks, developer portal, then reviewed third-party apps | 3 | E / Phase 17 (marketplace after API stability) | An ecosystem lets offices connect the tools clients already use and lets partners build country or industry extensions SANDI would not build itself | Backend (stable production core); scoped credentials; review process | As in the ecosystem section above: versioning and deprecation policy, sandbox, abuse controls, least-privilege app scopes, marketplace review of identity, security, and data handling before listing |
| Industry packs — vertical workflows, templates, terminology, and KPIs composing with Country Packs | 3 | H / Phase 15 | An office serving, for example, construction or retail clients gets that vertical's documents and checks without forking the core or weakening tax rules | Backend (pack composition); Country Pack composition testing; pilot evidence per vertical | As in the Industry Packs section above: a vertical ships only with pilot/customer evidence, its own acceptance criteria, and country × industry combination tests; never overrides Country Pack rules |
| Anonymized benchmarking (consent/privacy) — opt-in, aggregated comparisons (for example filing timeliness or rejection rates) across anonymized peer groups | 4 | H / Phases 19–20, only at real scale | An office or client could see how they compare with similar businesses — insight no single-company ERP can offer — but only if privacy is provably protected | Backend at scale; explicit consent; aggregation and privacy engineering; legal review per country | Explicit opt-in with opt-out and deletion; minimum cohort sizes and re-identification testing reviewed by qualified privacy counsel; no benchmark published from a cohort small enough to identify a participant; not started before the consented dataset is large enough to be both useful and safe |

### Sequencing summary

- **Tier 1 (design into Saudi pilot/commercial):** compliance radar, Excel
  smart mapping remembered per client, month-end close checklist, document
  vault, basic smart approvals, deterministic daily digest. These need
  backend and Country Pack work, not AI, and they are the office wedge.
- **Tier 2 (after backend, AI, and WhatsApp gates):** AI copilot briefing and
  rejected-invoice fix draft, WhatsApp OCR intake, multi-country tax
  calendar (Egypt first), duplicate detection, client health score, vault
  expiry AI, smart approval routing.
- **Tier 3 (needs accounting depth, ecosystem, or scale):** cashflow
  forecast and late-payment risk, fraud anomaly scoring, Arabic voice
  commands, offline POS sync, open API/webhooks/marketplace, industry packs.
- **Tier 4 (long-horizon exploration):** anonymized benchmarking, only with
  explicit consent, privacy evidence, and a dataset large enough to protect
  every participant.

A Tier 1 idea is not a promise to ship in the pilot: it means the pilot's
data model and workflows are designed so the idea can be built without
rework, and it ships when its gate passes. Likewise, a ★ top differentiator
in Tier 2 (AI copilot, WhatsApp intake) is sequenced by its dependencies,
not demoted in importance.

## Scaling architecture (design only, not built)

This section designs how SANDI grows to its first 1,000 office clients
without falling over, so the design decisions are made now and hosting is
bought later against evidence. Nothing here is implemented: the current
repository is still the static preview with synthetic/mock data — no API,
database, queue, cache, object storage, or worker exists yet, and no hosting
has been purchased. Every number below is a planning assumption to be
replaced by pilot measurements, not a forecast, a capacity claim, or an SLA.

Vendor stance: no hosting purchase and no vendor lock-in now. The design
uses portable building blocks — OCI containers, PostgreSQL, Redis-protocol
cache/queues (BullMQ), S3-compatible object storage, standard HTTP load
balancing, and OpenTelemetry — behind thin internal interfaces, so a managed
service can be adopted later for operations without rewriting domain code.
Any provider-specific feature (proprietary queues, databases, or functions)
needs an ADR showing the exit path before adoption.

### Shape: modular monolith, scaled horizontally

SANDI starts as the modular monolith in `docs/09-BACKEND-ARCHITECTURE.md`
(one deployable API, separate worker processes from the same codebase), not
microservices. Scale comes from running more stateless copies and from
keeping slow work off the request path:

```mermaid
flowchart LR
  CDN[CDN<br/>static assets only] --> LB[Load balancer]
  LB --> API1[API replica]
  LB --> API2[API replica]
  LB --> APIn[API replica n]
  API1 & API2 & APIn --> Pool[Connection pooler]
  Pool --> PG[(PostgreSQL primary)]
  PG -. async replication .-> RR[(Read replica)]
  API1 & API2 & APIn --> Redis[(Redis<br/>cache, rate limits, queues)]
  Redis --> W1[Workers: submission]
  Redis --> W2[Workers: Excel / PDF / OCR]
  Redis --> W3[Workers: notify / webhooks / reports]
  W1 & W2 & W3 --> Pool
  API1 & W2 --> Obj[(Private object storage)]
  W1 -. authorized adapter only .-> Auth[Tax authority]
```

- **Stateless API.** API replicas hold no session, file, or job state on
  local disk and need no sticky sessions. Sessions are server-side records
  (database/Redis) or short-lived tokens with a revocation path; uploads go
  straight to object storage via short-lived signed URLs; configuration and
  secrets come from the environment/secret service. Any replica can serve
  any request, be replaced during a deploy, or be added by autoscaling on
  CPU, request rate, and p95 latency — with a hard maximum so a traffic
  spike cannot become an unbounded bill.
- **Graceful behavior under load.** Every request has a deadline; list
  endpoints are cursor-paginated with capped page sizes; expensive
  operations (exports, bulk imports, portfolio reports) are accepted as
  jobs and return a job reference instead of running inline. When saturated,
  the API sheds load deliberately with `429`/`503` and `Retry-After` rather
  than queueing unboundedly and failing everything slowly.
- **Health and deploys.** Separate liveness/readiness checks (readiness
  fails when the database or pooler is unreachable, so the balancer drains
  the replica), graceful shutdown that finishes in-flight requests, and
  rolling deploys with expand-and-contract migrations (additive first,
  destructive only after old code is gone), so a deploy or a bad replica
  never takes the platform down.

### Capacity planning assumptions (to be measured, then replaced)

Planning envelope for the first commercial scale target. "Client" here is
ambiguous in everyday speech, so both readings are designed for: **1,000
offices** (paying tenants), each serving many client organizations.

| Assumption | Planning value | Derived load |
|---|---|---|
| Offices (tenants) | 1,000 | — |
| Client organizations per office | 50 average (median lower, p95 ~200) | ~50,000 client organizations |
| Staff users per office | 5 average | ~5,000 users; ~1,000 concurrent at a 20% peak |
| Invoices per client per month | 100 average | ~5M invoices/month, ~167k/day average |
| Peak shape | Peak day 4× average day; peak hour 15% of peak day (month-end, filing deadlines) | ~667k invoices on a peak day; ~100k in the peak hour (~28/second enqueue) |
| Invoice lines | 5 average | ~30M invoice + line rows/month |
| API traffic | ~1 request / 5 s per concurrent user, plus imports/API clients | ~200 req/s interactive; design/test for 500 req/s sustained, 1,000 req/s burst |
| Excel imports | 1 file/client/month, ~500 rows average | ~50,000 files and ~25M imported rows/month, concentrated at month-end |
| Stored artifacts | ~100 KB/invoice (XML + PDF + attachments, compressed) | ~500 GB/month before replication/versioning — storage lifecycle and tiering are a first-order cost, see below |

Rules that keep these numbers honest:

- They are re-measured at pilot (Horizon B) and again at each cohort gate
  below; the table is updated with observed medians/p95s, and any assumption
  off by more than 2× triggers a capacity review before the next cohort.
- SANDI is never onboarded beyond its tested envelope: cohort caps (pilot →
  ~100 offices → 1,000 offices) lift only after the load-test gate for the
  next envelope passes at **2× the target load** (headroom for a bad
  month-end coinciding with an incident).
- Authority throughput is an external ceiling, not ours to scale: submission
  design assumes the authority can be slow, rate-limited, or down, and
  absorbs that with queues and honest status, never with retry storms.

### PostgreSQL: pooling, indexes, partitioning, replicas

Detail in `docs/10-DATABASE-ARCHITECTURE.md`; scaling rules:

- **Pooling.** API and worker replicas connect through a transaction-mode
  pooler (for example PgBouncer) so replica count does not multiply database
  connections. Pool size is budgeted from the database's real capacity
  (roughly: cores × 2–4 active connections for the primary, split between
  API, workers, and admin/migrations with reserved headroom), not from
  replica count. Transaction pooling forbids session-level state: row-level
  security context, if used, is set transaction-locally
  (`SET LOCAL`), and prepared-statement behavior is verified against the
  pooler before production.
- **Indexes.** Every tenant-owned table carries tenant/office and client
  scope columns, and hot indexes lead with them — for example
  `(office_id, client_id, status, created_at)` for document lists,
  `(office_id, due_at)` for radar/tasks, and unique constraints that double
  as idempotency guards (below). Partial indexes cover hot subsets (pending
  submissions, open tasks); BRIN indexes suit append-only time-ordered
  tables. New queries ship with a query budget: `EXPLAIN` evidence on
  production-sized synthetic data, no N+1 patterns, and slow-query logging
  with an alert threshold. Indexes are created concurrently; a migration
  that would lock a hot table is redesigned, not scheduled and hoped for.
- **Partitioning (design-ready, adopted on evidence).** Tables start
  unpartitioned — at pilot scale partitioning is cost without benefit — but
  primary/unique keys on append-heavy tables (invoices, submission attempts,
  audit events, job/outbox records) are designed partition-ready. When a
  table's size or vacuum/index pressure crosses the trigger in the gates
  below, it is range-partitioned by month on its creation timestamp (which
  also makes retention/archival a partition detach instead of mass deletes),
  with tenant scope still enforced by columns, indexes, and authorization —
  partitioning is a physical layout, never the isolation mechanism. Hash
  partitioning by tenant is reserved for a proven hot-table problem, because
  it complicates unique constraints and cross-tenant reporting. A single
  outsized office is handled by the noisy-neighbor controls below and, at
  enterprise scale, a dedicated deployment cell — not by partitioning the
  whole platform around it.
- **Read replicas.** Portfolio dashboards, compliance radar, reports, and
  exports read from an asynchronously replicated read replica, keeping the
  primary for writes and read-your-writes paths (a user who just saved an
  invoice reads it from the primary, or the UI carries the written state).
  Replica lag is a monitored SLO input: if lag exceeds its threshold, reads
  fail back to the primary with load shedding on reports first, and stale
  data is never silently presented as current where a deadline or submission
  status depends on it.

### Tenant isolation and noisy-neighbor control

Isolation (authorization, scoped repositories, optional RLS, tenant-aware
storage/cache/queue keys) is specified in
`docs/11-MULTI-TENANT-ARCHITECTURE.md`. Scaling adds fairness, so one office
importing a year of invoices at month-end cannot starve 999 others:

- **Quotas and limits per office** (and per client/API key where relevant):
  request rate, concurrent requests, concurrent jobs, import file size and
  rows, export size, storage, and AI/OCR units. Limits are plan-based,
  visible to the office before they bite, and enforced server-side; hitting
  one returns a clear `429` with the limit and reset time, not a timeout.
- **Fair queueing.** Workers enforce per-office concurrency caps and
  weighted-fair dequeueing across offices, so a bulk import backlog drains
  at its fair share while interactive submissions from other offices proceed.
  Separate worker pools (bulkheads) for submission, imports/rendering/OCR,
  and notifications mean a PDF-rendering flood cannot block invoice
  submission.
- **Timeouts and circuit breakers** on every downstream (authority, OCR/AI
  provider, webhook consumer, email/WhatsApp provider): a slow dependency
  degrades its own feature with honest status, not the whole platform.
- **Abuse controls** at the edge and API: per-IP and per-credential rate
  limits, credential revocation, and anomaly alerts (a tenant suddenly at
  50× its baseline is paged as a possible compromise or runaway integration,
  with a kill switch per credential/tenant).

### Redis, queues, and asynchronous work

Redis serves three distinct jobs, each disposable in a different way:
cache, rate-limit counters, and BullMQ queues. PostgreSQL remains the
source of truth for all business state.

- **Cache** holds only derived, rebuildable data (reference/pack metadata,
  permission snapshots with short TTL, dashboard aggregates), keyed with
  tenant scope, with TTLs plus explicit invalidation on write and stampede
  protection (request coalescing / stale-while-revalidate) so a hot key
  expiring cannot thundering-herd the database. Losing Redis entirely must
  degrade performance, never correctness.
- **Queues** carry everything slow or external: invoice submission to the
  authority, Excel parsing/validation/commit, PDF rendering, OCR/AI
  extraction, notifications, webhook delivery, and report/export generation.
  Each queue has its own worker pool, concurrency, and priority policy;
  interactive work outranks bulk work.
- **Transactional outbox.** A state change and its job are committed
  atomically: the domain transaction writes an outbox row, and a relay
  enqueues it. A crash between "invoice saved" and "job enqueued" therefore
  cannot lose the submission, and Redis loss is recovered by re-relaying
  unacknowledged outbox rows. Job payloads carry IDs and scope, never
  documents, credentials, or secrets; workers re-authorize tenant/client
  scope from the database before acting.
- **Idempotency everywhere.** Submission, import commit, webhook delivery,
  and payment-adjacent actions carry idempotency keys backed by database
  unique constraints, so at-least-once delivery and client retries produce
  one effect. Duplicate Excel uploads and resent WhatsApp documents resolve
  to the existing record instead of creating twins.
- **Retry and dead-letter policy.** Only classified-retryable failures
  (timeouts, `429`/`5xx` from a dependency, connection resets) retry, with
  exponential backoff, jitter, a bounded attempt count, and respect for
  `Retry-After`. Terminal outcomes — an authority rejection, a validation
  failure, a malformed file — never retry; they become user-visible work
  (fix draft, error report) instead. Exhausted jobs land in a dead-letter
  queue with full context, an alert, and an audited replay tool; a poison
  job (one that crashes workers) is quarantined automatically so it cannot
  loop forever. Queue health is judged by **oldest-job age** against its
  SLO, not depth alone.

### Object storage and CDN

- Uploads, invoice XML/PDF artifacts, vault documents, and exports live in
  private S3-compatible object storage — never on API/worker disks and
  never in the database. Access is via short-lived signed URLs issued only
  after tenant/grant authorization; the storage path contains tenant scope
  for operations, but the path itself grants nothing.
- Uploads land in quarantine until type/size checks and malware scanning
  pass; content is checksummed, versioned, and written once (artifacts of an
  issued invoice are immutable; corrections are new versions/documents per
  the applicable Country Pack, never edits in place).
- Lifecycle rules tier cold artifacts to cheaper storage and expire
  transient files (import staging, export bundles) on a schedule, subject to
  the retention/legal-hold rules of each jurisdiction — lifecycle automation
  never deletes a record a pack requires keeping.
- The CDN serves only the static frontend and public assets. Tenant data is
  not CDN-cached; if signed-URL downloads later use CDN acceleration, it is
  with private, short-TTL signed URLs and no shared caching of tenant
  content.

### Rate limiting

Layered token buckets in Redis: edge (per IP), per credential/API key, per
office, per user, and stricter buckets for expensive endpoints (imports,
exports, OCR/AI, search). Limits return standard rate-limit headers and
`Retry-After`; internal traffic (workers, health checks) is exempt by
identity, not by network trust alone. Rate limits are a fairness and safety
mechanism first and a pricing lever second — a plan limit is communicated,
never discovered through mysterious failures.

### Observability, SLOs, and alerts

OpenTelemetry traces, metrics, and structured, redacted logs with a
correlation ID flowing UI → API → outbox → job → authority attempt, so any
invoice's full journey is reconstructable without exposing tenant data in
logs. Golden signals per service (latency, traffic, errors, saturation)
plus domain signals: queue oldest-age per queue, submission attempt
outcomes by authority error class, replica lag, pool saturation, quota
rejections, and per-office usage for cost/fairness review.

Draft SLOs — targets to be agreed with the owner and proven at the gates
below before anything is promised to customers; authority-side latency and
availability are measured and reported separately, never blended into
SANDI's numbers:

| Service | Draft target | Measured as |
|---|---|---|
| API availability | 99.9% monthly (commercial) | Successful non-`5xx` responses, excluding client `4xx` |
| API latency | p95 < 300 ms reads, < 500 ms writes that enqueue work | Server-side, per endpoint class |
| Submission enqueue durability | 100% of accepted submissions eventually attempted or dead-lettered with alert | Outbox reconciliation, zero silent loss |
| Submission attempt latency | p95 attempt starts < 60 s after enqueue when the authority is healthy | Queue age + worker pickup |
| Import processing | p95 preview ready < 5 min for a within-limits file at month-end load | Job timestamps |
| Data durability | RPO ≤ 15 min, RTO ≤ 4 h (initial; tighten by evidence/cost) | Restore-drill results, not backup-job success |

Alerts are symptom-based and pageable only when user impact is real or
imminent (SLO burn rate, queue age breach, pool saturation, replica lag,
dead-letter growth, backup/restore failure); everything else is a ticket.
Each alert links a runbook. A public status page and tenant-visible job/
submission status are part of the design, because honest status during an
authority outage is a feature offices will judge SANDI by.

### Backups and disaster recovery

- PostgreSQL: continuous WAL archiving with point-in-time recovery plus
  periodic base backups, encrypted, in a separate failure domain from the
  primary; object storage versioning with cross-domain replication of
  artifacts; Redis treated as rebuildable (cache cold-start, queues
  re-relayed from the outbox); infrastructure and configuration as code so
  the environment can be recreated, with secrets re-issued, not restored
  from backups.
- A backup that has never been restored is a hope, not a backup: restore
  drills into an isolated environment run before commercial launch and at
  least quarterly after, verifying row counts, artifact checksums, and a
  synthetic end-to-end invoice journey, with drill results recorded against
  the RPO/RTO targets above.
- Failure scope is designed in layers: replica/node loss is automatic
  (balancer + autoscaling), database primary loss is a promoted replica
  with a defined failover procedure and connection-string/pooler switch,
  and full-region loss is a restore-into-new-region procedure whose RTO is
  stated honestly rather than implied to be minutes. Tenant data export
  (documents, artifacts, audit) exists independent of disaster recovery, so
  an office is never locked in by its own records.

### Feature flags and safe change

Server-evaluated flags gate new behavior by office/cohort/percentage, with
kill switches for each external dependency and expensive feature (authority
submission per pack, OCR/AI, WhatsApp, imports) so an incident can disable
the bleeding feature without a deploy. Flags are never an authorization
bypass — permission checks run identically with a flag on or off — flag
changes are audited, flag evaluation fails safe (cached last-known value,
then the conservative default), and every flag has an owner and an expiry
date; stale flags are removed as debt, not accumulated.

### Modular monolith extraction seams

Extraction is earned by measurement, not anticipated by fashion. The seams
are prepared now so it stays cheap later: module boundaries with public
contracts (`docs/09-BACKEND-ARCHITECTURE.md`), data ownership per module,
cross-module effects via the outbox/events rather than shared-table writes,
and separate worker pools per workload class. The expected extraction order,
each only when its trigger fires (sustained resource profile unlike the rest,
independent scaling need, or team ownership):

1. Worker pools split by queue (already separate processes; cheapest step).
2. Submission/authority adapters, if authority traffic or certification
   isolation demands it.
3. Import/render/OCR processing, if bulk CPU work starves interactive paths
   despite bulkheads.
4. Reporting/read models, if dashboard load outgrows the read replica.
5. AI gateway, if model-provider scaling, cost control, or evaluation
   isolation requires it.

No distributed transactions across extracted services: each keeps its data,
integrates by events and idempotent APIs, and reconciles explicitly.

### Failure modes (designed responses)

| Failure | Designed response |
|---|---|
| API replica/node loss | Balancer drains it; autoscaling replaces it; no session or file loss (stateless) |
| Database primary loss | Replica promotion + pooler repoint; in-flight transactions fail cleanly and retry idempotently; RPO bounded by WAL archiving |
| Read replica lag/failure | Reads fail back to primary; reports shed first; stale-as-current never shown for deadlines/submission status |
| Redis loss | Cache cold-starts; rate limits fall back to conservative local buckets; queues re-relay from the PostgreSQL outbox; no business data lost |
| Authority slow/down/rate-limiting | Submissions queue with honest status; backoff + circuit breaker; offices see "waiting on authority", not errors or duplicates |
| Queue backlog (month-end) | Fair queueing + per-office caps; bulk yields to interactive; autoscale workers on oldest-job age; cohort/quotas prevent unbounded intake |
| Noisy/hot tenant | Quotas, concurrency caps, and fair dequeueing contain it; dedicated cell is the enterprise escape hatch |
| Malicious/huge Excel or upload | Size/row limits, quarantine + scan, sandboxed parsing with CPU/memory/time caps, formula-injection defenses; rejection is a report, not a crash |
| OCR/AI/provider outage or cost spike | Kill switch + quota; drafts simply wait; deterministic product keeps working; no LLM math fallback |
| Bad deploy or migration | Rolling deploy, readiness gating, expand-and-contract migrations, flag kill switches, tested rollback |
| Object storage outage | Uploads/downloads degrade with clear status; database state stays consistent; artifacts reconcile by checksum on recovery |
| Region loss | Restore-into-new-region per DR procedure; honest RTO; status communication from runbook |

### Load testing targets and scaling gates

Load tests run against a production-shaped staging environment with
synthetic data at production volume (seeded tenants, clients, and invoice
history), with the authority replaced by a controllable mock that can be
slow, rate-limiting, or down. Production and real authorities are never
load-tested. Scenarios:

| Scenario | Shape | Pass bar (draft, owner-agreed) |
|---|---|---|
| Month-end peak | 2× the 1,000-office envelope: ~1,000 concurrent users, 500 req/s sustained, ~56 invoice enqueues/s | p95 latency and error SLOs hold; queue oldest-age within SLO; no tenant starves another (fairness check with one office at 10× its share) |
| Invoice burst | 1,000 req/s for 15 min (deadline rush) | Load sheds with `429`/`503` + `Retry-After`, zero accepted-work loss, recovery to normal p95 within 15 min after |
| Excel storm | Month-end import wave: hundreds of concurrent within-limits files | Interactive API p95 unaffected (bulkhead proof); import previews within SLO; memory/CPU caps hold on hostile files |
| Authority degradation | Mock authority at 10× latency, then down 30 min, then recovering | No retry storm, no duplicates on recovery, backlog drains at fair share, statuses honest throughout |
| Soak | 24 h at average-day load | No memory/connection/file-descriptor leaks; pool and queue metrics flat |
| Failover drills | Kill API replicas, promote DB replica, drop Redis, during load | Responses per the failure-mode table; RPO/RTO measured, not assumed |

Scaling gates tie cohorts to evidence (also in
`docs/27-DEVELOPMENT-ROADMAP.md`):

| Gate | Before | Evidence required |
|---|---|---|
| S1 | Saudi pilot cohort (Horizon B) | Stateless API + pooler + outbox/queues in place; tenant-isolation and quota tests; load test at 10× pilot cohort; backup restore drill; alerts/runbooks live |
| S2 | Saudi commercial (Horizon C) | Load test at the ~100-office envelope ×2; month-end and authority-degradation scenarios pass; SLO dashboards and burn-rate alerts; DR drill meeting draft RPO/RTO |
| S3 | Onboarding beyond ~100 offices toward 1,000 | Month-end scenario at 2× the 1,000-office envelope passes; fairness/noisy-neighbor test; partitioning trigger review (adopt if thresholds met); cost-per-office measured within plan |
| S4 | Enterprise/residency cells, further countries (Horizons F/H) | Cell isolation proven (tenant pinned to cell/region, no silent cross-border movement); per-cell load and DR evidence; extraction only where a trigger above has fired |

### Cost control

Scale that bankrupts the product is a failure mode too. Unit economics are
tracked per office and per invoice from the pilot onward (compute, database,
storage GB-months, queue/worker time, OCR/AI units, egress, observability
volume), with budget alerts before the bill surprises anyone. Controls:
autoscaling floors/ceilings per pool, workers that scale down off-peak,
storage lifecycle tiering (the artifact volume above makes this the largest
lever), log/metric cardinality discipline, CDN for static assets to cut
egress, per-tenant AI/OCR quotas, and no reserved/committed capacity until
usage is measured and stable. Hosting is purchased against the S1/S2
evidence — sized for the tested envelope with headroom, on portable
components — not speculatively for the 1,000-office table on day one.

## Phased global rollout and gates

Phases advance on reviewed evidence. A phase may be designed early, but it is
not "done", sold, or marketed until its exit gate passes. No dates are
promised in this document.

| Horizon | Outcome | Exit gate (evidence required) |
|---|---|---|
| A. Preview (now) | Static UI, synthetic/mock data, docs | Honest labelling; no integration claims; lint/type/test/build pass |
| B. Saudi pilot | Backend, auth/tenancy, deterministic Saudi pack, office workflow for a limited cohort | Current official ZATCA sources reviewed; versioned fixtures; authorized sandbox evidence; tenant-isolation and security tests; scaling gate S1 (below); privacy review; support process; explicit pilot sign-off |
| C. Saudi commercial | Paid Saudi e-invoicing office product, hardened operations | Pilot exit criteria met; scaling gate S2 (below) and backup/restore drill; incident/support readiness; pricing/billing; claims reviewed against evidence |
| D. Egypt (second country) | Independent Egyptian Country Pack and office workflow | Full country launch gate below, with Egyptian official sources and local qualified review; no reuse of Saudi assumptions |
| E. Ecosystem beta | Public API + webhooks + developer portal sandbox | Stable production core; API versioning/deprecation policy; scoped credentials; abuse/rate-limit controls; external developer pilot |
| F. Enterprise track | SSO/SCIM, RBAC/ABAC depth, audit export, residency cells | Identity and authorization test evidence; residency actually operated per claimed region; enterprise support/SLA staffed |
| G. AI tiers | Read, then Draft, then Execute-with-approval | Per-tier evaluation, isolation and injection tests, approval/audit evidence; deterministic-calculation boundary verified |
| H. Further countries & industries | One Country Pack / Industry Pack at a time | Country launch gate (below) and/or industry acceptance with pilot evidence; combination testing |

Tracks E–G may proceed in parallel with C–D once their entry conditions hold,
but none may be marketed ahead of its gate, and none may delay or weaken the
Saudi-first, Egypt-second country sequence.

### Country launch gate (repeatable, per country)

A country is launched only when all of the following are evidenced:

1. Demand: named pilot customers/partners and a supportable go-to-market.
2. Sources: current official tax/authority material, dated and versioned,
   with a qualified local reviewer; unknowns recorded, not guessed.
3. Pack: Country Pack fixtures pass; authority sandbox/onboarding path (where
   one exists) exercised with authorized credentials; submission lifecycle
   reconciled end to end.
4. Localization: language/terminology review, currency/calendar handling,
   RTL/LTR and narrow-screen QA.
5. Legal/privacy: residency, retention, cross-border transfer, and consumer/
   business terms reviewed for the actual operating model.
6. Operations: pricing/billing, support coverage and language, incident and
   withdrawal/rollback plan if rules or authority access change.
7. Claims: every public statement (compliance, approval, coverage) checked
   against the evidence above before publication.

Failing any item keeps the country in research/preview status, labelled as
such, regardless of how much code exists.
