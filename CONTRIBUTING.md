# Contributing

Use a focused issue and feature branch, one accountable owner per task, Conventional Commits, and a pull request with behavior, docs, checks, and risks. Do not merge untested changes. Architecture changes require an ADR.

The inspected workspace has no Git metadata; a directory named .git is empty and read-only. Do not run Git operations as if this were a repository. Once a writable checkout exists, use main as stable and protect it with required checks.

Use Node.js 20.9+ and pnpm. Run lint, typecheck, tests, and static export before submitting. Review Arabic RTL, English LTR, mobile behavior, keyboard accessibility, error/empty states, and static routing.

Use only synthetic data. Never commit secrets or certificates. Regulatory claims need official source, artifact revision/date, and checked date. See AGENTS.md and the role briefs in agents/.
