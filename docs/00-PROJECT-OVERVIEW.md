# SANDI project overview

## Purpose and scope
Build a professional global business software platform: multi-country, multi-currency, and multi-language, with versioned Country Packs and Industry Packs, a public API/webhook/integration ecosystem, enterprise controls, and governed AI (strategy: `docs/32-GLOBAL-PLATFORM.md`). The first commercial product is SANDI E-Invoicing Office for Saudi accounting/business service providers managing multiple client organizations, entities, branches, registrations, profiles, and e-invoice units; Egypt is the second country, and further expansion passes a per-country launch gate. The repository begins as docs and a static frontend preview with synthetic/mock data. It is not connected to a backend, ZATCA, ETA, WhatsApp, or an LLM, and makes no compliance or approval claim.

## Product constraints
A business group contains multiple legal entities, potentially in different countries; entities may have branches, tax registrations, e-invoicing profiles, and EGS units. Tax identifiers belong to registrations, never a user or office account. The invoice domain is jurisdiction-neutral; country schemas and authority transport are versioned Country Packs/adapters, and Industry Packs compose with them without overriding tax rules. Saudi is first; Egypt is second, separately researched and not production-ready; every further country passes the launch gate in `docs/32-GLOBAL-PLATFORM.md` before it is sold or marketed.

## Context
~~~mermaid
flowchart LR
  Office[Service office] --> SANDI[SANDI workspace]
  Client[Client entities and branches] --> SANDI
  Staff[Office staff] --> SANDI
  SANDI -. future authorized adapter .-> ZATCA[ZATCA FATOORA]
  SANDI -. separately researched .-> ETA[Egyptian Tax Authority]
  SANDI -. opt-in only .-> WhatsApp[WhatsApp Business Platform]
  SANDI --> Audit[Audit and reporting]
~~~

## Foundation acceptance
Docs are cross-linked; facts, assumptions, and unknowns are distinguished; frontend exports using synthetic data; no sensitive data is committed; and integration claims only follow verified evidence. See PRD, roadmap, and open questions.
