# Frontend architecture

## Stack
Next.js App Router, React, strict TypeScript, Tailwind CSS, pnpm, static export preview. Node 20.20.2 exceeds the documented Next.js minimum 20.9. Selected versions are recorded in package.json/lockfile and must be verified via package tooling.

## Structure
Keep routes and shell thin. Reusable UI components are separate from features. Locale dictionaries/utilities own labels and formatting. Domain types model registration/invoice data. A typed data-access facade uses deterministic synthetic repositories now and can later use an API repository without moving fetch logic into components.

## Static constraints
Use output export. No Server Actions, API routes, runtime secrets, dynamic runtime routes, or server-only behavior. Use a base path for repository Pages, root for a custom domain. File selection stays ephemeral. Country logic and tax calculations remain outside UI.

## Verification
Run lint, strict typecheck, tests, build/export; inspect out/ and base path assets. Manually review Arabic RTL, English LTR, responsive layouts, and empty/error states.


## App architecture
~~~mermaid
flowchart TD
  Route[Static App Router page] --> Shell[Localized app shell]
  Shell --> Features[Feature screens]
  Features --> UI[Shared accessible UI]
  Features --> Facade[Typed data-access facade]
  Facade --> Demo[Deterministic synthetic repositories]
  Facade -. future adapter .-> API[Backend REST API]
  Country[Versioned Country Packs] -. server-only future contracts .-> API
~~~
