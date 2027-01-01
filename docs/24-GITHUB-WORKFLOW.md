# GitHub workflow

## Policy
main is stable. Use one feature branch and accountable owner per task, Conventional Commits, issue-linked PRs, review, and checks. No overlapping agent edits. Architecture changes need ADR. Never commit secrets or real data.

## CI
PR/push-to-main: install from frozen lock, lint, typecheck, test, static build; deploy artifact only from main after checks. Manual dispatch is supported. Limit Pages permissions and use the GitHub Pages environment.

## Current setup
Requested remote name is sandi-platform. The workspace has no Git metadata: .git is an empty read-only directory and git status rejects it. gh exists but authentication is invalid and GitHub API access is network-blocked. Do not claim remote creation or Pages activation.

## Recovery
Use a writable Git checkout; verify owner, name, visibility, auth, remote, branch protection, Pages source, and workflow. Do not overwrite unknown Git metadata.


## Repository discovered
The user created a public empty repository at [osamasanad2/sanadi](https://github.com/osamasanad2/sanadi), default branch main. The connected GitHub app confirms authenticated account osamasanad2 and push/admin permission. Local gh credentials remain invalid, but repository writes can use the connected GitHub app. Pages source/configuration still needs to be verified by an actual workflow run or repository settings.
