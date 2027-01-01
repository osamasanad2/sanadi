# SANDI project overview

## Purpose and scope
Build a global-ready AI-assisted business and financial platform. The first product is SANDI E-Invoicing Office for Saudi accounting/business service providers managing multiple client organizations, entities, branches, registrations, profiles, and e-invoice units. The repository begins as docs and a static frontend preview with synthetic data. It is not connected to a backend, ZATCA, ETA, WhatsApp, or an LLM.

## Product constraints
A business group contains multiple legal entities; entities may have branches, tax registrations, e-invoicing profiles, and EGS units. Tax identifiers belong to registrations, never a user or office account. The invoice domain is jurisdiction-neutral; country schemas and authority transport are versioned adapters. Saudi is first; Egypt is separately researched and not production-ready.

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
