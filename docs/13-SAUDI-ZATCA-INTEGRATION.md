# Saudi Country Pack and ZATCA adapter

## Research status (checked 2027-01-01)
Official ZATCA material describes FATOORA, EGS onboarding, a Developer Portal, Integration Sandbox, and Compliance and Enablement Toolbox SDK/validator. The developer manual documents CSR/CSID onboarding and tests for clearance/reporting flows. Standard and simplified documents have distinct reported/cleared behavior. These are technical research notes, not complete legal rules or evidence of SANDI approval.

## Architecture and gates
The pack owns versioned XML/UBL mapping, deterministic rules, QR/signature requirements, effective dates, and sources. Adapter owns authenticated transport, onboarding lifecycle, response parsing, normalized errors, idempotency, retry, and audit. Keep secrets/certificates backend-side; never store FATOORA portal passwords.

Before implementation, inventory exact current XML standards/data dictionary/security/API revisions and SDK release; build from those artifacts; validate fixtures with official SDK; test onboarding and standard/simplified flows only using authorized sandbox credentials; save sanitized evidence; review secret lifecycle, replay, and isolation; obtain pilot signoff. SDK success is not authority approval or accreditation.

Unknowns include exact effective specification, onboarding prerequisites, credentials, operational permissions, profile applicability, and timing nuances. Verify official sources at implementation time.

## Official references
- [ZATCA e-Invoicing](https://zatca.gov.sa/en/E-Invoicing/Pages/default.aspx)
- [ZATCA developer portal](https://zatca.gov.sa/en/E-Invoicing/SystemsDevelopers/Pages/default.aspx)
- [Developer Portal Manual](https://zatca.gov.sa/en/E-Invoicing/Introduction/Guidelines/Documents/DEVELOPER-PORTAL-MANUAL.pdf)
- [Detailed Technical Guideline](https://zatca.gov.sa/en/E-Invoicing/Introduction/Guidelines/Documents/E-invoicing-Detailed-Technical-Guideline.pdf)
