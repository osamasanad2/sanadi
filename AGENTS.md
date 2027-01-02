# Agent operating instructions

## Product context
SANDI is a global-ready business platform whose first product is an office workspace for Saudi e-invoicing providers managing many client organizations. This repository begins as a static preview. Read README.md and docs/00-PROJECT-OVERVIEW.md before changing product behavior.

## Boundaries
- Use synthetic data only. Never add customer documents, credentials, tokens, private keys, or certificates.
- Do not claim government integration, authorization, compliance certification, AI capability, or production readiness without evidence.
- Do not invent tax rules. Jurisdiction requirements need dated official sources and versioned Country Pack review.
- Keep invoice domain logic, Country Packs, adapters, and UI separate.
- The frontend target is static GitHub Pages (no Next API routes/Server Actions/runtime secrets in the frontend). The pilot backend is a separate process under `backend/` (ADR 0004); its secrets live only in a local git-ignored `.env`.
- Preserve existing work. Use branches and PR review when a writable Git checkout exists.

## Engineering
- Strict TypeScript; avoid any. Keep UI presentational and separate data access/business rules.
- Arabic is default. Support RTL/LTR, locale formatting, keyboard access, and responsive layouts.
- Record material architecture decisions under docs/adr/ and update linked docs.
- Run requested checks before reporting. Never claim an unrun check passed.
- Read role guidance under agents/ and use prompts/ for task briefs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
