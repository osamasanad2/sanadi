/**
 * Framework-agnostic authorization core for the future NestJS modular
 * monolith. Nest guards will adapt HTTP requests into these types; the
 * rules themselves stay testable without a server, database, or hosting.
 *
 * Authorization is deny-by-default and is never inferred from an ID:
 * an actor must hold an active membership in the tenant, a role granting
 * the permission, and (for client-scoped work) an unexpired service grant
 * covering the business group.
 */

export const PERMISSIONS = [
  "tenant.read",
  "tenant.manage",
  "member.invite",
  "member.manage",
  "client.read",
  "client.write",
  "registration.read",
  "registration.write",
  "invoice.read",
  "invoice.write",
  "invoice.submit",
  "import.run",
  "document.read",
  "document.write",
  "task.read",
  "task.write",
  "audit.read",
  "subscription.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  "owner",
  "admin",
  "accountant",
  "reviewer",
  "viewer",
  "support_readonly",
] as const;

export type Role = (typeof ROLES)[number];

const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  owner: PERMISSIONS,
  admin: [
    "tenant.read",
    "tenant.manage",
    "member.invite",
    "member.manage",
    "client.read",
    "client.write",
    "registration.read",
    "registration.write",
    "invoice.read",
    "invoice.write",
    "invoice.submit",
    "import.run",
    "document.read",
    "document.write",
    "task.read",
    "task.write",
    "audit.read",
  ],
  accountant: [
    "tenant.read",
    "client.read",
    "client.write",
    "registration.read",
    "registration.write",
    "invoice.read",
    "invoice.write",
    "invoice.submit",
    "import.run",
    "document.read",
    "document.write",
    "task.read",
    "task.write",
  ],
  reviewer: [
    "tenant.read",
    "client.read",
    "registration.read",
    "invoice.read",
    "invoice.submit",
    "document.read",
    "task.read",
    "task.write",
    "audit.read",
  ],
  viewer: [
    "tenant.read",
    "client.read",
    "registration.read",
    "invoice.read",
    "document.read",
    "task.read",
  ],
  // Support access is read-only here and must additionally be time-bound
  // and audited by the caller; it never grants client scope by itself.
  support_readonly: ["tenant.read", "audit.read"],
};

export interface Membership {
  readonly tenantId: string;
  readonly userId: string;
  readonly role: Role;
  readonly status: "invited" | "active" | "suspended" | "revoked";
  readonly expiresAt?: Date;
}

export interface ServiceGrant {
  readonly tenantId: string;
  readonly businessGroupId: string;
  readonly status: "active" | "suspended" | "expired" | "revoked";
  readonly validFrom: Date;
  readonly validUntil?: Date;
  /** Empty means every member with the permission; otherwise allow-list. */
  readonly assignedUserIds: readonly string[];
}

export interface AccessRequest {
  readonly actorUserId: string;
  readonly tenantId: string;
  readonly permission: Permission;
  readonly membership?: Membership;
  /** Required for client-scoped permissions. */
  readonly businessGroupId?: string;
  readonly grant?: ServiceGrant;
  readonly now: Date;
}

const CLIENT_SCOPED: ReadonlySet<Permission> = new Set([
  "client.read",
  "client.write",
  "registration.read",
  "registration.write",
  "invoice.read",
  "invoice.write",
  "invoice.submit",
  "import.run",
  "document.read",
  "document.write",
]);

export type AccessDecision =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly reason: AccessDenyReason };

export type AccessDenyReason =
  | "no_membership"
  | "membership_tenant_mismatch"
  | "membership_not_active"
  | "membership_expired"
  | "permission_not_granted"
  | "client_scope_required"
  | "no_service_grant"
  | "grant_tenant_mismatch"
  | "grant_client_mismatch"
  | "grant_not_active"
  | "grant_not_yet_valid"
  | "grant_expired"
  | "actor_not_assigned";

const deny = (reason: AccessDenyReason): AccessDecision => ({
  allowed: false,
  reason,
});

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function authorize(request: AccessRequest): AccessDecision {
  const { membership, grant, now } = request;

  if (!membership || membership.userId !== request.actorUserId) {
    return deny("no_membership");
  }
  if (membership.tenantId !== request.tenantId) {
    return deny("membership_tenant_mismatch");
  }
  if (membership.status !== "active") {
    return deny("membership_not_active");
  }
  if (membership.expiresAt && membership.expiresAt <= now) {
    return deny("membership_expired");
  }
  if (!roleHasPermission(membership.role, request.permission)) {
    return deny("permission_not_granted");
  }

  if (!CLIENT_SCOPED.has(request.permission)) {
    return { allowed: true };
  }
  if (!request.businessGroupId) {
    return deny("client_scope_required");
  }
  if (!grant) {
    return deny("no_service_grant");
  }
  if (grant.tenantId !== request.tenantId) {
    return deny("grant_tenant_mismatch");
  }
  if (grant.businessGroupId !== request.businessGroupId) {
    return deny("grant_client_mismatch");
  }
  if (grant.status !== "active") {
    return deny("grant_not_active");
  }
  if (grant.validFrom > now) {
    return deny("grant_not_yet_valid");
  }
  if (grant.validUntil && grant.validUntil <= now) {
    return deny("grant_expired");
  }
  if (
    grant.assignedUserIds.length > 0 &&
    !grant.assignedUserIds.includes(request.actorUserId)
  ) {
    return deny("actor_not_assigned");
  }
  return { allowed: true };
}

/**
 * Tenant scope that every repository query must carry. Returning a fresh
 * object prevents callers from mutating a shared scope between requests.
 */
export function tenantScope(tenantId: string): { tenantId: string } {
  if (!tenantId.trim()) {
    throw new Error("tenantId is required for every tenant-owned query");
  }
  return { tenantId };
}

export function assertSameTenant(
  expectedTenantId: string,
  record: { readonly tenantId: string },
): void {
  if (record.tenantId !== expectedTenantId) {
    // Callers map this to a scoped 404 so existence never leaks across
    // tenants; it is deliberately not a descriptive authorization error.
    throw new CrossTenantAccessError();
  }
}

export class CrossTenantAccessError extends Error {
  readonly code = "not_found" as const;
  constructor() {
    super("Resource not found");
    this.name = "CrossTenantAccessError";
  }
}
