import { describe, expect, it } from "vitest";
import {
  assertSameTenant,
  authorize,
  CrossTenantAccessError,
  tenantScope,
  type Membership,
  type ServiceGrant,
} from "./access";
import {
  addMoney,
  assertInvoiceTransition,
  canTransitionInvoice,
  decideIdempotency,
  decideJobOutcome,
  money,
  outboxEvent,
  requestFingerprint,
  retryDelayMs,
  tenantQueueName,
  DEFAULT_QUEUE_POLICY,
} from "./reliability";
import { BACKEND_MODULES, moduleByName } from "./modules";

const now = new Date("2027-01-02T00:00:00Z");

const membership: Membership = {
  tenantId: "tenant-a",
  userId: "user-1",
  role: "accountant",
  status: "active",
};

const grant: ServiceGrant = {
  tenantId: "tenant-a",
  businessGroupId: "group-1",
  status: "active",
  validFrom: new Date("2026-01-01T00:00:00Z"),
  assignedUserIds: [],
};

describe("authorization and tenant isolation", () => {
  it("allows an active member with permission and covering grant", () => {
    expect(
      authorize({
        actorUserId: "user-1",
        tenantId: "tenant-a",
        permission: "invoice.write",
        membership,
        businessGroupId: "group-1",
        grant,
        now,
      }),
    ).toEqual({ allowed: true });
  });

  it("denies cross-tenant membership and cross-tenant grants", () => {
    expect(
      authorize({
        actorUserId: "user-1",
        tenantId: "tenant-b",
        permission: "invoice.read",
        membership,
        businessGroupId: "group-1",
        grant,
        now,
      }),
    ).toEqual({ allowed: false, reason: "membership_tenant_mismatch" });

    expect(
      authorize({
        actorUserId: "user-1",
        tenantId: "tenant-a",
        permission: "invoice.read",
        membership,
        businessGroupId: "group-1",
        grant: { ...grant, tenantId: "tenant-b" },
        now,
      }),
    ).toEqual({ allowed: false, reason: "grant_tenant_mismatch" });
  });

  it("denies by default: no membership, viewer writing, expired grant, unassigned actor", () => {
    const base = {
      actorUserId: "user-1",
      tenantId: "tenant-a",
      businessGroupId: "group-1",
      grant,
      now,
    } as const;
    expect(authorize({ ...base, permission: "invoice.read" })).toEqual({
      allowed: false,
      reason: "no_membership",
    });
    expect(
      authorize({
        ...base,
        permission: "invoice.write",
        membership: { ...membership, role: "viewer" },
      }),
    ).toEqual({ allowed: false, reason: "permission_not_granted" });
    expect(
      authorize({
        ...base,
        permission: "invoice.read",
        membership,
        grant: { ...grant, validUntil: new Date("2026-12-31T00:00:00Z") },
      }),
    ).toEqual({ allowed: false, reason: "grant_expired" });
    expect(
      authorize({
        ...base,
        permission: "invoice.read",
        membership,
        grant: { ...grant, assignedUserIds: ["someone-else"] },
      }),
    ).toEqual({ allowed: false, reason: "actor_not_assigned" });
  });

  it("tenant scope is mandatory and cross-tenant records look like 404", () => {
    expect(tenantScope("tenant-a")).toEqual({ tenantId: "tenant-a" });
    expect(() => tenantScope(" ")).toThrow();
    expect(() => assertSameTenant("tenant-a", { tenantId: "tenant-b" })).toThrow(
      CrossTenantAccessError,
    );
  });
});

describe("idempotency", () => {
  const candidate = {
    tenantId: "tenant-a",
    key: "key-1",
    fingerprint: requestFingerprint({ total: 100, lines: [1, 2] }),
  };

  it("fingerprints are independent of key order", () => {
    expect(requestFingerprint({ b: 1, a: { d: 4, c: 3 } })).toBe(
      requestFingerprint({ a: { c: 3, d: 4 }, b: 1 }),
    );
  });

  it("executes first, replays completed, waits in progress, conflicts on new payload", () => {
    const record = {
      ...candidate,
      status: "completed" as const,
      expiresAt: new Date("2027-01-03T00:00:00Z"),
    };
    expect(decideIdempotency(undefined, candidate, now)).toEqual({ action: "execute" });
    expect(decideIdempotency(record, candidate, now)).toEqual({ action: "replay" });
    expect(
      decideIdempotency({ ...record, status: "in_progress" }, candidate, now),
    ).toEqual({ action: "wait" });
    expect(
      decideIdempotency(
        record,
        { ...candidate, fingerprint: requestFingerprint({ total: 101 }) },
        now,
      ),
    ).toEqual({ action: "conflict" });
    expect(
      decideIdempotency(
        { ...record, expiresAt: new Date("2027-01-01T00:00:00Z") },
        candidate,
        now,
      ),
    ).toEqual({ action: "execute" });
  });
});

describe("queue policy", () => {
  it("backoff grows, stays bounded, and is deterministic per job", () => {
    const first = retryDelayMs(DEFAULT_QUEUE_POLICY, "job-1", 1);
    expect(first).toBe(retryDelayMs(DEFAULT_QUEUE_POLICY, "job-1", 1));
    expect(first).toBeGreaterThanOrEqual(DEFAULT_QUEUE_POLICY.baseDelayMs / 2);
    expect(retryDelayMs(DEFAULT_QUEUE_POLICY, "job-1", 30)).toBeLessThanOrEqual(
      DEFAULT_QUEUE_POLICY.maxDelayMs,
    );
  });

  it("dead-letters non-retryable and exhausted jobs", () => {
    expect(decideJobOutcome(DEFAULT_QUEUE_POLICY, "job-1", 1, false)).toEqual({
      action: "dead_letter",
    });
    expect(
      decideJobOutcome(
        DEFAULT_QUEUE_POLICY,
        "job-1",
        DEFAULT_QUEUE_POLICY.maxAttempts,
        true,
      ),
    ).toEqual({ action: "dead_letter" });
    expect(decideJobOutcome(DEFAULT_QUEUE_POLICY, "job-1", 1, true).action).toBe("retry");
  });

  it("partitions queues per tenant", () => {
    expect(tenantQueueName("invoice-submission", "tenant-a")).toBe(
      "invoice-submission:tenant-a",
    );
    expect(() => tenantQueueName("invoice-submission", "")).toThrow();
  });
});

describe("money, outbox, lifecycle, modules", () => {
  it("money is exact integer minor units in one currency", () => {
    expect(addMoney(money(1050n, "SAR"), money(250n, "SAR")).amountMinor).toBe(1300n);
    expect(() => addMoney(money(1n, "SAR"), money(1n, "EGP"))).toThrow();
    expect(() => money(1n, "sar")).toThrow();
  });

  it("outbox payloads never carry secrets", () => {
    const event = {
      tenantId: "tenant-a",
      aggregateType: "invoice",
      aggregateId: "inv-1",
      eventType: "invoice.pending_submission",
      payload: { invoiceId: "inv-1" },
      occurredAt: now,
    };
    expect(outboxEvent(event)).toBe(event);
    expect(() =>
      outboxEvent({ ...event, payload: { apiToken: "synthetic" } }),
    ).toThrow();
  });

  it("invoice lifecycle allows only declared transitions", () => {
    expect(canTransitionInvoice("draft", "validating")).toBe(true);
    expect(canTransitionInvoice("pending_submission", "cleared")).toBe(true);
    expect(canTransitionInvoice("pending_submission", "reported")).toBe(true);
    expect(canTransitionInvoice("cleared", "draft")).toBe(false);
    expect(() => assertInvoiceTransition("reported", "failed")).toThrow();
  });

  it("module map has unique names and resolvable dependencies", () => {
    const names = BACKEND_MODULES.map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    for (const mod of BACKEND_MODULES) {
      for (const dep of mod.dependsOn) {
        expect(names).toContain(dep);
      }
    }
    expect(moduleByName("country-packs").ownsTables).toContain("submission_attempts");
  });
});
