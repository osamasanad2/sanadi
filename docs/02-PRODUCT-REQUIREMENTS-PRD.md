# Product requirements (PRD)

## Goal
Deliver an office-oriented Saudi e-invoicing product for organizing client work, registrations, invoice preparation, and submission outcomes. First deliverable is a frontend preview; production requires later backend and compliance gates.

## Users
Office owner/admin, operations manager, accountant/operator, client contact, read-only auditor. Details are in docs/03-TARGET-MARKETS-AND-USERS.md.

## MVP requirements
- Workspace shell, Arabic default, English switch, correct direction, searchable nav, responsive behavior.
- Client list/detail with synthetic entities, assignments, branches, documents, activity.
- Registration list/form for multiple registrations and lifecycle history.
- Invoice list/detail/create with types, amounts, statuses, response placeholders.
- Excel wizard: mapping, preview, deterministic validation, row report; no persistent upload in preview.
- Dashboard metrics and activity clearly labeled demo data.
- Integration status does not imply a live connection.
- AI examples explicitly say engine disconnected.
- Static export and a replaceable API boundary.

## Quality and release
Strict types, accessible controls, locale formatting, no secrets, deterministic fixtures, no LLM tax math. Production pilot requires tenant-scoped auth, tested isolation, durable lifecycle, official-spec review, secret/certificate procedures, backup/restore, monitoring, support, and explicit pilot signoff.

## Open questions
Tenant/delegation boundary, pricing, country selection, data residency, and exact pilot integration scope are tracked in docs/30-DECISIONS-AND-OPEN-QUESTIONS.md.
