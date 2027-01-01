# Egypt Country Pack and ETA integration

## Research status (checked 2027-01-01)
ETA's official eInvoicing/eReceipt SDK describes APIs for taxpayer ERP/POS systems, REST/JSON interaction, XML/JSON document formats, and asynchronous processing for some operations. It documents authentication, document type/version, submission, query, notifications, and retrieval. Do not assume Egypt follows Saudi FATOORA, EGS, clearance, or certificate lifecycle.

## Architecture and gates
Create separate Egypt pack with invoice and receipt document types, schema/version discovery, validation, signature requirements, auth, submission, notifications, cancellation/rejection, response archive, and environment config. Keep receipt and invoice paths distinct where ETA specifies. Credentials/signing material remain server-side.

Recheck current SDK/release notes/API, onboarding, signature, and environment requirements before implementation. Use authorized preproduction credentials and qualified local tax/privacy review before production.

## Open questions
Current document versions, certificate/trust setup, auth scopes, taxpayer onboarding, receipt-specific lifecycle, endpoint status, and privacy obligations need direct confirmation.

## Official references
- [Egyptian Tax Authority](https://www.eta.gov.eg/)
- [ETA eInvoicing and eReceipt SDK](https://sdk.invoicing.eta.gov.eg/)
- [ETA API overview](https://sdk.invoicing.eta.gov.eg/api/)
- [ETA getting started](https://sdk.invoicing.eta.gov.eg/start/)
