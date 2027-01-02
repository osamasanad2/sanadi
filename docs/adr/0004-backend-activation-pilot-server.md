# ADR 0004 — Backend activation: minimal pilot server before NestJS

Status: accepted (owner directed backend start + Ubuntu self-host pilot,
2027-01-02, superseding the "backend last" sequencing for a pilot wave).

## Decision

Activate the backend as a minimal, dependency-light Node HTTP server
(`backend/server/`, only runtime dependency `pg`) over the existing
tested domain core (`backend/src/access.ts`, `reliability.ts`) and the
PostgreSQL schema/RLS of migration 0001, plus migration 0002
(scrypt password auth, hashed bearer sessions, narrow SECURITY DEFINER
pre-auth lookups owned by a NOLOGIN BYPASSRLS role).

Route groups mirror `backend/src/modules.ts` so each can become a
NestJS module later without contract changes; NestJS adoption is
deferred until hosting/team scale justify its dependency weight.

## Boundaries kept

- Frontend stays a static GitHub Pages preview; the API is a separate
  process the owner runs on his Ubuntu device (Docker Compose, ports
  bound to 127.0.0.1 by default).
- Synthetic/pilot data only. No ZATCA/ETA connection or claim;
  `cleared`/`reported` cannot be set through the API.
- Tax identifiers stored as HMAC + last4 only; no plaintext, no
  authority passwords, keys, or certificates anywhere.
- Tenant isolation in depth: RBAC + service grants in the API,
  composite tenant FKs, and FORCE RLS with transaction-local context;
  the API role has no DDL and no BYPASSRLS.
- Real client data is gated on: RLS integration test green on the real
  database, backup/restore drill, HTTPS/VPN access, least-role
  accountant account, explicit owner go-ahead.
