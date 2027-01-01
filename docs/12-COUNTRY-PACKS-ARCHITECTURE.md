# Country Packs architecture

A Country Pack is a versioned jurisdiction module for supported document types, schema metadata, deterministic validation, formatting, tax treatment references, signing/QR workflow, provider contract, and effective interval. It does not imply legal approval.

Flow: common invoice domain → selection by jurisdiction/effective date/registration/profile → pack mapping and validation → provider adapter → normalized lifecycle. Persist pack ID/version, rule source, and effective date.

Packs move through draft, reviewed, active, superseded, withdrawn. Changes need official source links, compliance signoff, fixtures, migration impact assessment, and ADR when architecture changes. Unknown/expired rules block submission and create review work.

Saudi research follows ZATCA artifacts and SDK/sandbox verification. Egypt is independently researched; do not reuse Saudi lifecycle assumptions. Avoid country conditionals across common/UI modules.
