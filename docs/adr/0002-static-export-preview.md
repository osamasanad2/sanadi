# ADR 0002: Static export for the first preview

- Status: Accepted
- Date: 2027-01-01

## Context
The initial UI should be reviewable before backend services; GitHub Pages is the requested preview host.

## Decision
Use Next.js App Router with static export, synthetic fixtures, local data facade, and no runtime-only features. CI derives Pages base path from repository name.

## Consequences
Static host can publish without secrets, but cannot provide server actions, secure authentication, API routes, or private processing. Production can add backend behind UI contracts. GitHub deployment awaits writable repository and valid auth.
