# ADR 0001: Modular monolith with versioned Country Packs

- Status: Accepted
- Date: 2027-01-01

## Context
Shared business workflows must coexist with different country document rules and authority protocols. Microservices add deployment and consistency cost before scale or boundaries are proven.

## Decision
Use a modular monolith with explicit domains. Separate common invoice lifecycle from versioned Country Packs and provider adapters. Persist pack version and effective date with documents/submissions.

## Consequences
Development and transactions remain simple; future extraction remains possible. Country rules must not leak into common/UI code. Changes need official sources, fixtures, review, and evidence.
