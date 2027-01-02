/** Input validation helpers. Every failure is a 400 with a stable code. */

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message: string) => new HttpError(400, "validation_error", message);
export const unauthorized = () => new HttpError(401, "unauthorized", "Missing or invalid authentication");
export const forbidden = () => new HttpError(403, "forbidden", "Permission not granted");
export const notFound = () => new HttpError(404, "not_found", "Resource not found");
export const conflict = (message: string) => new HttpError(409, "conflict", message);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function requireUuid(value: unknown, field: string): string {
  if (!isUuid(value)) throw badRequest(`${field} must be a UUID`);
  return value;
}

export function requireString(value: unknown, field: string, max = 200): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max) {
    throw badRequest(`${field} is required (max ${max} characters)`);
  }
  return value.trim();
}

export function optionalString(value: unknown, field: string, max = 200): string | undefined {
  if (value === undefined || value === null) return undefined;
  return requireString(value, field, max);
}

export function requireEnum<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw badRequest(`${field} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

export function requireDate(value: unknown, field: string): Date {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw badRequest(`${field} must be an ISO date-time`);
  }
  return new Date(value);
}

export function optionalDate(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === null) return undefined;
  return requireDate(value, field);
}

/** Money is integer minor units, never floats. */
export function requireMinor(value: unknown, field: string): bigint {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw badRequest(`${field} must be a non-negative integer (minor units)`);
  }
  return BigInt(value);
}

/**
 * Quantity as a decimal string/number with up to 6 places, returned scaled
 * by 1e6 as BigInt so line totals stay exact.
 */
export function requireQuantityScaled(value: unknown, field: string): bigint {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^\d+(\.\d{1,6})?$/.test(text)) {
    throw badRequest(`${field} must be a positive decimal with up to 6 places`);
  }
  const [whole, frac = ""] = text.split(".");
  const scaled = BigInt(whole) * 1_000_000n + BigInt(frac.padEnd(6, "0"));
  if (scaled <= 0n) throw badRequest(`${field} must be greater than zero`);
  return scaled;
}

export interface InvoiceLineInput {
  description: string;
  quantityScaled: bigint;
  unitPriceMinor: bigint;
  taxMinor: bigint;
}

export interface InvoiceTotals {
  subtotalMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
  lineTotalsMinor: bigint[];
}

/**
 * Deterministic invoice totals. Tax per line is supplied by the caller
 * (Country Pack rules arrive later from official sources); this server
 * invents no tax rule and never uses floats for money.
 */
export function computeInvoiceTotals(lines: readonly InvoiceLineInput[]): InvoiceTotals {
  let subtotal = 0n;
  let tax = 0n;
  const lineTotals: bigint[] = [];
  for (const line of lines) {
    // round(quantity * unitPrice) with half-up on the scaled quantity
    const lineSubtotal = (line.quantityScaled * line.unitPriceMinor + 500_000n) / 1_000_000n;
    subtotal += lineSubtotal;
    tax += line.taxMinor;
    lineTotals.push(lineSubtotal + line.taxMinor);
  }
  return { subtotalMinor: subtotal, taxMinor: tax, totalMinor: subtotal + tax, lineTotalsMinor: lineTotals };
}

export function minorToJson(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw badRequest("amount exceeds the supported range");
  }
  return Number(value);
}
