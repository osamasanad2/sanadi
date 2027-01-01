/**
 * Modular-monolith module map. Each entry becomes one NestJS module when
 * hosting is approved; boundaries are declared now so contracts, schema,
 * and tests already respect them. Country Packs stay isolated adapters —
 * no country conditional may leak into generic modules or the UI.
 */

export interface BackendModule {
  readonly name: string;
  readonly responsibility: string;
  readonly ownsTables: readonly string[];
  readonly dependsOn: readonly string[];
}

export const BACKEND_MODULES: readonly BackendModule[] = [
  {
    name: "identity",
    responsibility: "Users, sessions, MFA readiness; identity is separate from tenant membership.",
    ownsTables: ["users"],
    dependsOn: [],
  },
  {
    name: "tenancy",
    responsibility: "Office tenants, memberships, roles, service relationships and grants.",
    ownsTables: ["tenants", "memberships", "service_relationships"],
    dependsOn: ["identity"],
  },
  {
    name: "clients",
    responsibility: "Business groups, legal entities, and branches managed for clients.",
    ownsTables: ["business_groups", "legal_entities", "branches"],
    dependsOn: ["tenancy"],
  },
  {
    name: "registrations",
    responsibility: "Multiple tax registrations per legal entity, e-invoice profiles, EGS units.",
    ownsTables: ["tax_registrations", "einvoice_profiles", "egs_units"],
    dependsOn: ["clients"],
  },
  {
    name: "invoicing",
    responsibility: "Generic invoice engine and lifecycle; deterministic money/tax math only.",
    ownsTables: ["invoices", "invoice_lines"],
    dependsOn: ["registrations"],
  },
  {
    name: "country-packs",
    responsibility: "Versioned, effective-dated jurisdiction adapters (SA first, EG second). Isolated; official sources only.",
    ownsTables: ["submission_attempts", "authority_responses"],
    dependsOn: ["invoicing"],
  },
  {
    name: "imports",
    responsibility: "Excel import preview, column mapping memory, queued commit with idempotency.",
    ownsTables: ["import_jobs"],
    dependsOn: ["clients", "invoicing"],
  },
  {
    name: "documents",
    responsibility: "Private object-storage references; tenant-aware paths and signed URLs.",
    ownsTables: ["document_objects"],
    dependsOn: ["tenancy"],
  },
  {
    name: "tasks",
    responsibility: "Follow-up tasks and notifications, including registration/authorization expiry.",
    ownsTables: ["tasks"],
    dependsOn: ["tenancy"],
  },
  {
    name: "audit",
    responsibility: "Append-only audit events for privileged and PII-touching actions.",
    ownsTables: ["audit_events"],
    dependsOn: ["tenancy"],
  },
  {
    name: "platform",
    responsibility: "Transactional outbox, idempotency keys, queue policies, quotas and rate limits.",
    ownsTables: ["outbox_events", "idempotency_keys"],
    dependsOn: [],
  },
] as const;

export function moduleByName(name: string): BackendModule {
  const found = BACKEND_MODULES.find((m) => m.name === name);
  if (!found) {
    throw new Error(`Unknown backend module: ${name}`);
  }
  return found;
}

/** Stable API error shape; messages are safe to show, codes are stable. */
export interface ApiError {
  readonly code: string;
  readonly message: string;
  readonly requestId: string;
  readonly retryable: boolean;
  readonly fieldIssues?: readonly { field: string; issue: string }[];
}

export function apiError(error: ApiError): ApiError {
  if (!error.code.trim() || !error.requestId.trim()) {
    throw new Error("API errors require a stable code and requestId");
  }
  return error;
}
