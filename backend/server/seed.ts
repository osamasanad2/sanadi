/**
 * Idempotent pilot seed: one office tenant + owner user + membership,
 * and optionally (SEED_DEMO=1) one clearly synthetic client with a draft
 * tax registration and a draft invoice for the accountant test.
 *
 * Connects with DATABASE_URL (sandi_app). Deterministic UUIDs derived
 * from slug/email let the seed set the RLS context before inserting, so
 * no bypass is needed. Re-running resets the owner password to
 * SEED_OWNER_PASSWORD. Never seed real client data with this script.
 */
import { deterministicUuid, hashPassword, taxIdentifierDigest } from "./auth.js";
import { createPool, withTenant } from "./db.js";

const databaseUrl = process.env.DATABASE_URL;
const tenantName = process.env.SEED_TENANT_NAME ?? "SANDI Pilot Office";
const tenantSlug = process.env.SEED_TENANT_SLUG ?? "pilot-office";
const ownerEmail = (process.env.SEED_OWNER_EMAIL ?? "").toLowerCase();
const ownerName = process.env.SEED_OWNER_NAME ?? "Pilot Owner";
const ownerPassword = process.env.SEED_OWNER_PASSWORD ?? "";
const pepper = process.env.TAX_ID_PEPPER ?? "";

if (!databaseUrl) throw new Error("DATABASE_URL is required");
if (!ownerEmail.includes("@")) throw new Error("SEED_OWNER_EMAIL is required");
if (ownerPassword.length < 12 || ownerPassword.includes("CHANGE_ME")) {
  throw new Error("SEED_OWNER_PASSWORD must be at least 12 characters and not a placeholder");
}
if (process.env.SEED_DEMO === "1" && pepper.length < 16) {
  throw new Error("TAX_ID_PEPPER is required for SEED_DEMO=1");
}

const tenantId = deterministicUuid(`tenant:${tenantSlug}`);
const ownerId = deterministicUuid(`user:${ownerEmail}`);
const pool = createPool(databaseUrl);
const passwordHash = await hashPassword(ownerPassword);

await withTenant(pool, tenantId, ownerId, async (client) => {
  await client.query(
    `INSERT INTO tenants (id, name, slug) VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, updated_at = now()`,
    [tenantId, tenantName, tenantSlug],
  );
  await client.query(
    `INSERT INTO users (id, email, display_name, password_hash) VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name,
       password_hash = EXCLUDED.password_hash, status = 'active', updated_at = now()`,
    [ownerId, ownerEmail, ownerName, passwordHash],
  );
  await client.query(
    `INSERT INTO memberships (tenant_id, user_id, role, status)
     VALUES ($1, $2, 'owner', 'active')
     ON CONFLICT (tenant_id, user_id) DO UPDATE SET role = 'owner', status = 'active', updated_at = now()`,
    [tenantId, ownerId],
  );

  if (process.env.SEED_DEMO === "1") {
    const groupId = deterministicUuid(`demo-group:${tenantSlug}`);
    const entityId = deterministicUuid(`demo-entity:${tenantSlug}`);
    const registrationId = deterministicUuid(`demo-registration:${tenantSlug}`);
    const invoiceId = deterministicUuid(`demo-invoice:${tenantSlug}`);
    // Clearly synthetic identifier for workflow testing only.
    const digest = taxIdentifierDigest("300000000000003", pepper);
    await client.query(
      `INSERT INTO business_groups (id, tenant_id, name)
       VALUES ($1, $2, 'منشأة تجريبية — بيانات اصطناعية')
       ON CONFLICT (id) DO NOTHING`,
      [groupId, tenantId],
    );
    await client.query(
      `INSERT INTO legal_entities (id, tenant_id, business_group_id, legal_name, country_code)
       VALUES ($1, $2, $3, 'Synthetic Demo Establishment (test data only)', 'SA')
       ON CONFLICT (id) DO NOTHING`,
      [entityId, tenantId, groupId],
    );
    await client.query(
      `INSERT INTO service_relationships (tenant_id, business_group_id, valid_from)
       SELECT $1, $2, now()
       WHERE NOT EXISTS (SELECT 1 FROM service_relationships
                         WHERE tenant_id = $1 AND business_group_id = $2)`,
      [tenantId, groupId],
    );
    await client.query(
      `INSERT INTO tax_registrations
         (id, tenant_id, legal_entity_id, country_code, registration_type,
          identifier_hash, identifier_last4, status, effective_from)
       VALUES ($1, $2, $3, 'SA', 'vat', $4, $5, 'draft', now())
       ON CONFLICT (id) DO NOTHING`,
      [registrationId, tenantId, entityId, digest.hash, digest.last4],
    );
    await client.query(
      `INSERT INTO invoices
         (id, tenant_id, business_group_id, legal_entity_id, tax_registration_id,
          document_type, state, currency, subtotal_minor, tax_minor, total_minor,
          issue_at, source_timezone)
       VALUES ($1, $2, $3, $4, $5, 'tax_invoice', 'draft', 'SAR', 100000, 15000, 115000,
               now(), 'Asia/Riyadh')
       ON CONFLICT (id) DO NOTHING`,
      [invoiceId, tenantId, groupId, entityId, registrationId],
    );
    await client.query(
      `INSERT INTO invoice_lines
         (tenant_id, invoice_id, position, description, quantity,
          unit_price_minor, tax_minor, total_minor, currency)
       VALUES ($1, $2, 0, 'خدمة تجريبية (بيانات اصطناعية)', 1, 100000, 15000, 115000, 'SAR')
       ON CONFLICT (tenant_id, invoice_id, position) DO NOTHING`,
      [tenantId, invoiceId],
    );
    console.log(`demo client seeded: businessGroupId=${groupId} legalEntityId=${entityId}`);
  }
});

console.log(`seeded tenant ${tenantSlug} (${tenantId}), owner ${ownerEmail}`);
console.log("Login: POST /auth/login, then send x-tenant-id with the tenant id above.");
await pool.end();
