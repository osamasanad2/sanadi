-- SANDI backend foundation, migration 0001 (not deployed anywhere yet).
-- PostgreSQL 16+. Apply with Prisma Migrate once hosting is approved.
-- Rollback before pilot: drop schema objects created here; after real data
-- exists, use forward-fix migrations and point-in-time restore instead.

-- gen_random_uuid() is core PostgreSQL 13+; no extension required.

CREATE TYPE membership_role AS ENUM ('owner','admin','accountant','reviewer','viewer','support_readonly');
CREATE TYPE membership_status AS ENUM ('invited','active','suspended','revoked');
CREATE TYPE grant_status AS ENUM ('active','suspended','expired','revoked');
CREATE TYPE registration_status AS ENUM ('draft','active','expiring','expired','suspended','revoked');
CREATE TYPE invoice_state AS ENUM ('draft','validating','pending_submission','cleared','reported','rejected','failed');
CREATE TYPE import_job_status AS ENUM ('uploaded','preview_ready','queued','running','completed','failed','cancelled');
CREATE TYPE task_status AS ENUM ('open','in_progress','done','dismissed');
CREATE TYPE task_priority AS ENUM ('critical','high','normal','low');
CREATE TYPE idempotency_status AS ENUM ('in_progress','completed','failed');

CREATE TABLE tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  locale text NOT NULL DEFAULT 'ar',
  status text NOT NULL DEFAULT 'active',
  mfa_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  role membership_role NOT NULL,
  status membership_status NOT NULL DEFAULT 'invited',
  expires_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id),
  UNIQUE (tenant_id, id)
);
CREATE INDEX memberships_user_status_idx ON memberships (user_id, status);

CREATE TABLE business_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id)
);
CREATE INDEX business_groups_tenant_status_idx ON business_groups (tenant_id, status);

CREATE TABLE service_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  business_group_id uuid NOT NULL,
  status grant_status NOT NULL DEFAULT 'active',
  valid_from timestamptz(6) NOT NULL,
  valid_until timestamptz(6),
  assigned_user_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, business_group_id)
    REFERENCES business_groups (tenant_id, id) ON DELETE RESTRICT,
  CHECK (valid_until IS NULL OR valid_until > valid_from)
);
CREATE INDEX service_relationships_scope_idx
  ON service_relationships (tenant_id, business_group_id, status);

CREATE TABLE legal_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  business_group_id uuid NOT NULL,
  legal_name text NOT NULL,
  country_code char(2) NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, business_group_id)
    REFERENCES business_groups (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX legal_entities_group_idx ON legal_entities (tenant_id, business_group_id);

CREATE TABLE branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  legal_entity_id uuid NOT NULL,
  name text NOT NULL,
  city text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, legal_entity_id)
    REFERENCES legal_entities (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX branches_entity_idx ON branches (tenant_id, legal_entity_id);

CREATE TABLE tax_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  legal_entity_id uuid NOT NULL,
  country_code char(2) NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  registration_type text NOT NULL,
  identifier_hash text NOT NULL,
  identifier_last4 char(4) NOT NULL,
  identifier_ciphertext text,
  status registration_status NOT NULL DEFAULT 'draft',
  effective_from timestamptz(6) NOT NULL,
  effective_until timestamptz(6),
  authorization_expires_at timestamptz(6),
  source text NOT NULL DEFAULT 'manual',
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, country_code, registration_type, identifier_hash),
  FOREIGN KEY (tenant_id, legal_entity_id)
    REFERENCES legal_entities (tenant_id, id) ON DELETE RESTRICT,
  CHECK (effective_until IS NULL OR effective_until > effective_from)
);
CREATE INDEX tax_registrations_entity_status_idx
  ON tax_registrations (tenant_id, legal_entity_id, status);
CREATE INDEX tax_registrations_authorization_expiry_idx
  ON tax_registrations (tenant_id, authorization_expires_at);

CREATE TABLE einvoice_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  tax_registration_id uuid NOT NULL,
  country_pack text NOT NULL,
  pack_version text NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, tax_registration_id)
    REFERENCES tax_registrations (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX einvoice_profiles_registration_idx
  ON einvoice_profiles (tenant_id, tax_registration_id);

CREATE TABLE egs_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  einvoice_profile_id uuid NOT NULL,
  unit_name text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  credential_ref text,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, einvoice_profile_id)
    REFERENCES einvoice_profiles (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX egs_units_profile_idx ON egs_units (tenant_id, einvoice_profile_id);

CREATE TABLE invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  business_group_id uuid NOT NULL,
  legal_entity_id uuid NOT NULL,
  branch_id uuid,
  tax_registration_id uuid,
  einvoice_profile_id uuid,
  document_type text NOT NULL,
  state invoice_state NOT NULL DEFAULT 'draft',
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  subtotal_minor bigint NOT NULL,
  tax_minor bigint NOT NULL,
  total_minor bigint NOT NULL,
  issue_at timestamptz(6) NOT NULL,
  source_timezone text NOT NULL,
  country_pack text,
  pack_version text,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, business_group_id)
    REFERENCES business_groups (tenant_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id, legal_entity_id)
    REFERENCES legal_entities (tenant_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id, branch_id)
    REFERENCES branches (tenant_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id, tax_registration_id)
    REFERENCES tax_registrations (tenant_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id, einvoice_profile_id)
    REFERENCES einvoice_profiles (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX invoices_tenant_state_issue_idx ON invoices (tenant_id, state, issue_at);
CREATE INDEX invoices_group_state_idx ON invoices (tenant_id, business_group_id, state);

CREATE TABLE invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  invoice_id uuid NOT NULL,
  position integer NOT NULL CHECK (position >= 0),
  description text NOT NULL,
  quantity numeric(18,6) NOT NULL,
  unit_price_minor bigint NOT NULL,
  tax_minor bigint NOT NULL,
  total_minor bigint NOT NULL,
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, invoice_id, position),
  FOREIGN KEY (tenant_id, invoice_id)
    REFERENCES invoices (tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE submission_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  invoice_id uuid NOT NULL,
  attempt_number integer NOT NULL CHECK (attempt_number > 0),
  idempotency_key text NOT NULL,
  status text NOT NULL,
  started_at timestamptz(6) NOT NULL DEFAULT now(),
  finished_at timestamptz(6),
  error_code text,
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, invoice_id, attempt_number),
  UNIQUE (tenant_id, idempotency_key),
  FOREIGN KEY (tenant_id, invoice_id)
    REFERENCES invoices (tenant_id, id) ON DELETE RESTRICT
);

CREATE TABLE authority_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  submission_attempt_id uuid NOT NULL,
  outcome text NOT NULL,
  authority_reference text,
  raw_payload_ref text,
  raw_payload_hash text,
  received_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, submission_attempt_id)
    REFERENCES submission_attempts (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX authority_responses_attempt_idx
  ON authority_responses (tenant_id, submission_attempt_id);

CREATE TABLE import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  business_group_id uuid NOT NULL,
  status import_job_status NOT NULL DEFAULT 'uploaded',
  file_ref text NOT NULL,
  column_mapping jsonb,
  row_count integer CHECK (row_count IS NULL OR row_count >= 0),
  error_count integer NOT NULL DEFAULT 0 CHECK (error_count >= 0),
  idempotency_key text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, idempotency_key),
  FOREIGN KEY (tenant_id, business_group_id)
    REFERENCES business_groups (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX import_jobs_status_idx ON import_jobs (tenant_id, status, created_at);

CREATE TABLE document_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  storage_key text NOT NULL,
  content_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  sha256 text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, storage_key)
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  business_group_id uuid,
  kind text NOT NULL,
  title text NOT NULL,
  priority task_priority NOT NULL DEFAULT 'normal',
  status task_status NOT NULL DEFAULT 'open',
  due_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, business_group_id)
    REFERENCES business_groups (tenant_id, id) ON DELETE RESTRICT
);
CREATE INDEX tasks_queue_idx ON tasks (tenant_id, status, priority, due_at);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  actor_user_id uuid,
  actor_kind text NOT NULL DEFAULT 'user',
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  request_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id)
);
CREATE INDEX audit_events_tenant_time_idx ON audit_events (tenant_id, created_at);
CREATE INDEX audit_events_resource_idx ON audit_events (tenant_id, resource_type, resource_id);

CREATE TABLE outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  aggregate_type text NOT NULL,
  aggregate_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  occurred_at timestamptz(6) NOT NULL DEFAULT now(),
  published_at timestamptz(6),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  UNIQUE (tenant_id, id)
);
CREATE INDEX outbox_unpublished_idx ON outbox_events (published_at, occurred_at);

CREATE TABLE idempotency_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  key text NOT NULL,
  operation text NOT NULL,
  fingerprint text NOT NULL,
  status idempotency_status NOT NULL DEFAULT 'in_progress',
  response_ref text,
  expires_at timestamptz(6) NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, key)
);
CREATE INDEX idempotency_expiry_idx ON idempotency_keys (expires_at);

-- Append-only enforcement for audit and authority history.
CREATE OR REPLACE FUNCTION sandi_reject_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'append-only table: %', TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_events_append_only
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION sandi_reject_mutation();
-- A submission attempt may be completed exactly once (finished_at set);
-- after that it is immutable, and deletes are always rejected.
CREATE OR REPLACE FUNCTION sandi_guard_submission_attempt() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' OR OLD.finished_at IS NOT NULL THEN
    RAISE EXCEPTION 'submission attempt is immutable once finished'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER submission_attempts_append_only
  BEFORE UPDATE OR DELETE ON submission_attempts
  FOR EACH ROW EXECUTE FUNCTION sandi_guard_submission_attempt();
CREATE TRIGGER authority_responses_append_only
  BEFORE UPDATE OR DELETE ON authority_responses
  FOR EACH ROW EXECUTE FUNCTION sandi_reject_mutation();

-- Row-level security as defense in depth. The API/worker sets
-- app.tenant_id and app.actor_id transaction-locally after authorization;
-- application checks remain mandatory and IDs never grant access.
CREATE OR REPLACE FUNCTION sandi_current_tenant() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')::uuid
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sandi_current_actor() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.actor_id', true), '')::uuid
$$ LANGUAGE sql STABLE;

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY tenants_isolation ON tenants
  USING (id = sandi_current_tenant())
  WITH CHECK (id = sandi_current_tenant());

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
CREATE POLICY users_self ON users
  USING (id = sandi_current_actor())
  WITH CHECK (id = sandi_current_actor());

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'memberships','business_groups','service_relationships','legal_entities',
    'branches','tax_registrations','einvoice_profiles','egs_units','invoices',
    'invoice_lines','submission_attempts','authority_responses','import_jobs',
    'document_objects','tasks','audit_events','outbox_events','idempotency_keys'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (tenant_id = sandi_current_tenant()) '
      'WITH CHECK (tenant_id = sandi_current_tenant())',
      table_name || '_tenant_isolation', table_name
    );
  END LOOP;
END;
$$;
