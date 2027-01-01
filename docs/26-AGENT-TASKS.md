# Agent task board

Status: READY means defined, IN PROGRESS means actively owned, BLOCKED means dependency prevents work, DONE requires evidence and review.

| ID | Task | Owner | Status | Depends on | Exit evidence |
|---|---|---|---|---|---|
| FND-01 | Writable Git checkout and remote | DevOps | BLOCKED | workspace/auth | git status, remote, owner verified |
| FND-02 | Docs and ADRs | Orchestrator | IN PROGRESS | none | docs cross-linked and reviewed |
| FE-01 | Static shell, locale, dashboard | Frontend | READY | FE architecture | responsive RTL/LTR and export |
| FE-02 | Clients and details | Frontend | READY | FE-01 | synthetic list/detail and assignment |
| FE-03 | Registrations/invoice UI | Frontend | READY | FE-01 | forms and lifecycle states |
| FE-04 | Excel wizard | Frontend | READY | contracts | mapping, preview, errors |
| BE-01 | Domain/API contract | Backend | READY | PRD/ADR | OpenAPI and tenant model |
| COMP-01 | ZATCA artifact inventory | Compliance | READY | official docs | source ledger and fixture plan |
| COMP-02 | ETA pack research | Compliance | READY | ETA SDK | independent lifecycle research |
| SEC-01 | Threat/privacy review | QA/security | READY | domain/hosting | reviewed threat/control log |
| OPS-01 | Pages deployment | DevOps | READY | writable GitHub repo | successful workflow and smoke check |

Git operations are blocked by absent read-only metadata. GitHub auth is invalid and network access restricted.


## Updated repository status
User provided the created repository URL via screenshot; connected GitHub confirms public osamasanad2/sanadi with push/admin access and default main. GitHub app is available despite invalid local gh authentication. Local Git metadata is still unavailable; project can be committed through GitHub's connected API. Pages deployment remains pending workflow execution and verification.
