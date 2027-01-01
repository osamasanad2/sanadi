import { createHash } from "node:crypto";

/**
 * Reliability primitives shared by the API and workers: idempotency,
 * queue retry policy, transactional outbox events, exact money, and the
 * invoice lifecycle guard. Pure functions only — persistence and Redis /
 * BullMQ adapters arrive with the hosted backend phase.
 */

// ---------------------------------------------------------------- money

/** Money is integer minor units plus an ISO 4217 code; never a float. */
export interface Money {
  readonly amountMinor: bigint;
  readonly currency: string;
}

export function money(amountMinor: bigint, currency: string): Money {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error(`Invalid ISO 4217 currency code: ${currency}`);
  }
  return { amountMinor, currency };
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
  return money(a.amountMinor + b.amountMinor, a.currency);
}

// ---------------------------------------------------------- idempotency

/** Canonical JSON: stable key order so fingerprints survive re-encoding. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`)
    .join(",")}}`;
}

export function requestFingerprint(payload: unknown): string {
  return createHash("sha256").update(canonicalJson(payload)).digest("hex");
}

export type IdempotencyRecordStatus = "in_progress" | "completed" | "failed";

export interface IdempotencyRecord {
  readonly tenantId: string;
  readonly key: string;
  readonly fingerprint: string;
  readonly status: IdempotencyRecordStatus;
  readonly expiresAt: Date;
}

export type IdempotencyDecision =
  | { readonly action: "execute" }
  | { readonly action: "replay" }
  | { readonly action: "wait" }
  | { readonly action: "conflict" };

/**
 * Decide what a repeated request may do. The database enforces uniqueness
 * on (tenant_id, key); this function decides semantics once a row exists.
 * Same key + different payload is always a conflict, never a silent retry.
 */
export function decideIdempotency(
  existing: IdempotencyRecord | undefined,
  candidate: { tenantId: string; key: string; fingerprint: string },
  now: Date,
): IdempotencyDecision {
  if (!existing || existing.expiresAt <= now) {
    return { action: "execute" };
  }
  if (existing.tenantId !== candidate.tenantId || existing.key !== candidate.key) {
    return { action: "execute" };
  }
  if (existing.fingerprint !== candidate.fingerprint) {
    return { action: "conflict" };
  }
  switch (existing.status) {
    case "completed":
      return { action: "replay" };
    case "in_progress":
      return { action: "wait" };
    case "failed":
      return { action: "execute" };
  }
}

// ---------------------------------------------------------------- queue

export interface QueuePolicy {
  readonly maxAttempts: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
}

export const DEFAULT_QUEUE_POLICY: QueuePolicy = {
  maxAttempts: 8,
  baseDelayMs: 5_000,
  maxDelayMs: 15 * 60_000,
};

/**
 * Deterministic exponential backoff with bounded jitter derived from the
 * job id, so retries spread out without needing randomness in tests.
 * Attempt numbering starts at 1 for the first failure.
 */
export function retryDelayMs(
  policy: QueuePolicy,
  jobId: string,
  failedAttempt: number,
): number {
  if (failedAttempt < 1) {
    throw new Error("failedAttempt starts at 1");
  }
  const exponential = policy.baseDelayMs * 2 ** (failedAttempt - 1);
  const capped = Math.min(exponential, policy.maxDelayMs);
  const hash = createHash("sha256").update(`${jobId}:${failedAttempt}`).digest();
  const jitterRatio = (hash[0] ?? 0) / 255; // 0..1
  return Math.round(capped * (0.5 + jitterRatio / 2));
}

export type JobOutcome =
  | { readonly action: "retry"; readonly delayMs: number }
  | { readonly action: "dead_letter" };

export function decideJobOutcome(
  policy: QueuePolicy,
  jobId: string,
  failedAttempt: number,
  retryable: boolean,
): JobOutcome {
  if (!retryable || failedAttempt >= policy.maxAttempts) {
    return { action: "dead_letter" };
  }
  return { action: "retry", delayMs: retryDelayMs(policy, jobId, failedAttempt) };
}

/**
 * Fair-queueing key: heavy work is partitioned per tenant so one office
 * importing thousands of invoices cannot starve every other office.
 */
export function tenantQueueName(queue: string, tenantId: string): string {
  if (!queue.trim() || !tenantId.trim()) {
    throw new Error("queue and tenantId are required");
  }
  return `${queue}:${tenantId}`;
}

// --------------------------------------------------------------- outbox

export interface OutboxEvent {
  readonly tenantId: string;
  readonly aggregateType: string;
  readonly aggregateId: string;
  readonly eventType: string;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly occurredAt: Date;
}

/**
 * Outbox rows are written in the same transaction as the domain change;
 * a relay publishes them to BullMQ afterwards. Payloads carry IDs and
 * state, never secrets, certificates, or document contents.
 */
export function outboxEvent(event: OutboxEvent): OutboxEvent {
  for (const field of ["tenantId", "aggregateType", "aggregateId", "eventType"] as const) {
    if (!event[field].trim()) {
      throw new Error(`Outbox event field is required: ${field}`);
    }
  }
  const forbidden = ["password", "secret", "token", "privateKey", "certificate"];
  for (const key of Object.keys(event.payload)) {
    if (forbidden.some((word) => key.toLowerCase().includes(word.toLowerCase()))) {
      throw new Error(`Outbox payload must not contain: ${key}`);
    }
  }
  return event;
}

// ------------------------------------------------------ invoice lifecycle

export const INVOICE_STATES = [
  "draft",
  "validating",
  "pending_submission",
  "cleared",
  "reported",
  "rejected",
  "failed",
] as const;

export type InvoiceState = (typeof INVOICE_STATES)[number];

/**
 * Generic lifecycle only. Country Packs decide which terminal state a
 * document reaches (for example clearance vs reporting flows); no
 * jurisdiction rule is encoded here and no authority connection exists yet.
 */
const TRANSITIONS: Readonly<Record<InvoiceState, readonly InvoiceState[]>> = {
  draft: ["validating"],
  validating: ["draft", "pending_submission", "failed"],
  pending_submission: ["cleared", "reported", "rejected", "failed"],
  cleared: [],
  reported: [],
  rejected: ["draft"],
  failed: ["validating", "pending_submission"],
};

export function canTransitionInvoice(from: InvoiceState, to: InvoiceState): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertInvoiceTransition(from: InvoiceState, to: InvoiceState): void {
  if (!canTransitionInvoice(from, to)) {
    throw new Error(`Illegal invoice transition: ${from} -> ${to}`);
  }
}
