# Excel and CSV integration

## Flow
Select → inspect → map → preview → validate → show warnings/errors → confirm draft import → record result. Templates are versioned and locale-aware. Static demo keeps file local and ephemeral.

## Safety
Backend enforces type/MIME allowlist, size and row limits, parser isolation, encoding checks, malware scanning if available, formula-injection prevention on exports, and storage expiry. Never execute macros/formulas. Sanitize generated cells beginning with spreadsheet formula markers.

## Quality
Mapping supports required/optional fields, explicit transformations, locale-aware dates/decimals, duplicate detection, row reasons, and downloadable error report. Separate parse failure, business validation, and authority result. Do not silently coerce currency or registration identifiers.

Acceptance: outcomes are understandable; repeated imports cannot create duplicates; server validates independently.
