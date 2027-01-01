# Development roadmap

Exit each stage on reviewed evidence; compliance stages require current official sources and qualified review.

| Phase | Goal/deliverables | Dependencies/risks | Tests and exit |
|---|---|---|---|
| 0 Repo/docs | writable repo, docs, ADR | metadata/auth | docs reviewed, remote verified |
| 1 Frontend | shell, locale, tokens, facade | stable package set | lint/type/build/export, RTL/LTR |
| 2 Dashboard/clients | portfolio, filters/details | domain fixtures | responsive and role-state review |
| 3 Registration/invoice UI | multiple registrations, draft lifecycle | domain review | validation/state checks |
| 4 Excel | map, preview, errors, templates | file-safety design | parser/injection tests |
| 5 Backend/database | modular API, Postgres/Prisma | API/ERD | migration/integration tests |
| 6 Auth/tenancy | sessions, grants, RBAC | threat model | cross-tenant denial |
| 7 Saudi engine | pack, deterministic XML/rules | current ZATCA artifacts | versioned fixtures, SDK validation |
| 8 ZATCA sandbox | onboarding/submission | authorized credentials | sanitized evidence/reconciliation |
| 9 Security/compliance | privacy, pen test, operations | production design | signoffs/restore drill |
| 10 Saudi pilot | limited cohort/support | previous gates | owner-approved exit |
| 11 AI/automation | gateway, drafts, workflows | consent/evaluation | safety/isolation/approvals |
| 12 WhatsApp | official provider/templates | consent/provider | opt-out/idempotency/audit |
| 13 Egypt | separate invoice/receipt pack | current ETA artifacts | sandbox/local review |
| 14 Accounting/ERP | ledger, sales, purchases, inventory | finance domain | reconciliation/posting controls |
| 15 Industry packs | prioritized verticals | customer evidence | pack-specific acceptance |
| 16 Global | new jurisdiction packs | market/legal review | independent country gate |

Track owner, scope, dependencies, risk, tests, acceptance, and evidence in docs/26-AGENT-TASKS.md.
