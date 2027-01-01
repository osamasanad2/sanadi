# Testing strategy

Unit: lifecycle, exact money, country rules, mapping. Integration: persistence/transactions, queues, storage, API, adapter stubs. E2E: onboarding, scope, import, invoice lifecycle, roles, locale. Security: tenant isolation, IDOR, auth, uploads, XSS/CSRF, secrets, prompt injection, replay. Accessibility: keyboard, semantics, contrast, focus, RTL/LTR.

Country fixtures are synthetic and tied to exact pack/source versions. Use official SDK/validator and authorized sandbox where applicable; save sanitized evidence. Fixtures do not certify compliance.

Preview checks: lint, strict typecheck, requested tests, production static export, inspect out/ and Pages base-path assets, manually review desktop/mobile and Arabic/English.

A passing build is not security/compliance signoff. Report only checks actually run.
