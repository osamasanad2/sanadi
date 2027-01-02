/**
 * SANDI pilot API server (backend activation wave).
 *
 * Deliberately a minimal, dependency-light Node HTTP server over the
 * tested domain core in ../src (access.ts RBAC + reliability.ts lifecycle)
 * and the PostgreSQL schema/RLS from migration 0001/0002. Module
 * boundaries mirror src/modules.ts so each route group can become a
 * NestJS module later without changing contracts. No ZATCA/ETA
 * connection exists; cleared/reported states are reserved for a future
 * authority adapter and cannot be set through this API.
 */
import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { authorize, type Membership, type Permission, type Role, type ServiceGrant } from "../src/access.js";
import { canTransitionInvoice, type InvoiceState } from "../src/reliability.js";
import {
  DUMMY_PASSWORD_HASH,
  RateLimiter,
  hashToken,
  newSessionToken,
  taxIdentifierDigest,
  verifyPassword,
} from "./auth.js";
import { audit, withActor, withTenant, type Client, type Pool } from "./db.js";
import {
  HttpError,
  badRequest,
  computeInvoiceTotals,
  conflict,
  forbidden,
  isUuid,
  minorToJson,
  notFound,
  optionalString,
  requireDate,
  requireEnum,
  requireMinor,
  requireQuantityScaled,
  requireString,
  requireUuid,
  unauthorized,
  type InvoiceLineInput,
} from "./validate.js";

export interface AppConfig {
  pool: Pool;
  taxIdPepper: string;
  sessionHours?: number;
  corsOrigins?: string[];
  version?: string;
}

interface Actor {
  userId: string;
  tenantId: string;
  membership: Membership;
}

/** States a human may set in the pilot; authority states stay reserved. */
const MANUAL_INVOICE_STATES = ["draft", "validating", "failed"] as const;

export function createApp(config: AppConfig): Server {
  const sessionHours = config.sessionHours ?? 12;
  const loginLimiter = new RateLimiter(10, 15 * 60 * 1000);

  return createServer((req, res) => {
    handle(req, res).catch((error: unknown) => sendError(res, error, randomUUID()));
  });

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const requestId = randomUUID();
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = req.method ?? "GET";
    setSecurityHeaders(res, req);
    if (method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    try {
      const body = method === "GET" || method === "DELETE" ? {} : await readJsonBody(req);
      const result = await route(method, path, url, req, body, requestId);
      sendJson(res, result.status, result.body);
    } catch (error) {
      sendError(res, error, requestId);
    }
  }

  function setSecurityHeaders(res: ServerResponse, req: IncomingMessage): void {
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("x-frame-options", "DENY");
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader("cache-control", "no-store");
    const origin = req.headers.origin;
    if (origin && (config.corsOrigins ?? []).includes(origin)) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("access-control-allow-headers", "authorization, content-type, x-tenant-id, idempotency-key");
      res.setHeader("access-control-allow-methods", "GET, POST, PATCH, DELETE, OPTIONS");
      res.setHeader("vary", "origin");
    }
  }

  async function route(
    method: string,
    path: string,
    url: URL,
    req: IncomingMessage,
    body: Record<string, unknown>,
    requestId: string,
  ): Promise<{ status: number; body: unknown }> {
    const seg = path.split("/").filter(Boolean);

    if (method === "GET" && path === "/health") {
      let db = "down";
      try {
        await config.pool.query("SELECT 1");
        db = "ok";
      } catch {
        db = "down";
      }
      return {
        status: db === "ok" ? 200 : 503,
        body: { status: db === "ok" ? "ok" : "degraded", db, version: config.version ?? "0.1.0-pilot", time: new Date().toISOString() },
      };
    }

    if (method === "POST" && path === "/auth/login") return login(req, body);
    if (method === "POST" && path === "/auth/logout") {
      const session = await requireSession(req);
      await withActor(config.pool, session.userId, (client) =>
        client.query("UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL", [session.sessionId]),
      );
      return { status: 200, body: { ok: true } };
    }
    if (method === "GET" && path === "/auth/me") {
      const session = await requireSession(req);
      const memberships = await loginMemberships(session.userId);
      return { status: 200, body: { userId: session.userId, memberships } };
    }

    // Everything below needs a session + tenant + active membership.
    const actor = await requireActor(req);

    if (seg[0] === "clients") return clients(method, seg, actor, body, requestId, req);
    if (seg[0] === "invoices") return invoices(method, seg, url, actor, body, requestId, req);
    throw notFound();
  }

  // ---- auth -----------------------------------------------------------

  async function login(req: IncomingMessage, body: Record<string, unknown>) {
    const email = requireString(body.email, "email", 200).toLowerCase();
    const password = requireString(body.password, "password", 200);
    const ip = req.socket.remoteAddress ?? "unknown";
    if (!loginLimiter.allow(`${ip}:${email}`)) {
      throw new HttpError(429, "rate_limited", "Too many login attempts; try again later");
    }
    const { rows } = await config.pool.query(
      "SELECT * FROM sandi_auth_lookup($1)",
      [email],
    );
    const user = rows[0] as
      | { user_id: string; email: string; display_name: string; password_hash: string | null; status: string }
      | undefined;
    const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_PASSWORD_HASH);
    if (!user || !ok || user.status !== "active") throw unauthorized();

    const { token, tokenHash } = newSessionToken();
    const expiresAt = new Date(Date.now() + sessionHours * 3600 * 1000);
    await withActor(config.pool, user.user_id, (client) =>
      client.query(
        "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
        [user.user_id, tokenHash, expiresAt],
      ),
    );
    return {
      status: 200,
      body: {
        token,
        expiresAt: expiresAt.toISOString(),
        user: { id: user.user_id, email: user.email, displayName: user.display_name },
        memberships: await loginMemberships(user.user_id),
      },
    };
  }

  async function loginMemberships(userId: string) {
    const { rows } = await config.pool.query("SELECT * FROM sandi_login_memberships($1)", [userId]);
    return rows.map((r: Record<string, unknown>) => ({
      tenantId: r.tenant_id,
      tenantName: r.tenant_name,
      role: r.role,
      status: r.status,
    }));
  }

  async function requireSession(req: IncomingMessage): Promise<{ sessionId: string; userId: string }> {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) throw unauthorized();
    const { rows } = await config.pool.query("SELECT * FROM sandi_session_lookup($1)", [hashToken(token)]);
    const session = rows[0] as
      | { session_id: string; user_id: string; expires_at: Date; revoked_at: Date | null }
      | undefined;
    if (!session || session.revoked_at || new Date(session.expires_at) <= new Date()) throw unauthorized();
    return { sessionId: session.session_id, userId: session.user_id };
  }

  async function requireActor(req: IncomingMessage): Promise<Actor> {
    const session = await requireSession(req);
    const tenantId = req.headers["x-tenant-id"];
    if (!isUuid(tenantId)) throw badRequest("x-tenant-id header (UUID) is required");
    const membership = await withTenant(config.pool, tenantId, session.userId, async (client) => {
      const { rows } = await client.query(
        "SELECT tenant_id, user_id, role, status, expires_at FROM memberships WHERE tenant_id = $1 AND user_id = $2",
        [tenantId, session.userId],
      );
      return rows[0] as Record<string, unknown> | undefined;
    });
    if (!membership) throw forbidden();
    return {
      userId: session.userId,
      tenantId,
      membership: {
        tenantId,
        userId: session.userId,
        role: membership.role as Role,
        status: membership.status as Membership["status"],
        expiresAt: membership.expires_at ? new Date(membership.expires_at as string) : undefined,
      },
    };
  }

  /**
   * Permission + client-scope check inside the caller's transaction.
   * Role failures are 403; grant/scope failures are 404 so a client the
   * actor cannot see is indistinguishable from one that does not exist.
   */
  async function authorizeClient(
    client: Client,
    actor: Actor,
    permission: Permission,
    businessGroupId: string,
  ): Promise<void> {
    const { rows } = await client.query(
      `SELECT tenant_id, business_group_id, status, valid_from, valid_until, assigned_user_ids
       FROM service_relationships
       WHERE tenant_id = $1 AND business_group_id = $2
       ORDER BY created_at DESC LIMIT 1`,
      [actor.tenantId, businessGroupId],
    );
    const row = rows[0] as Record<string, unknown> | undefined;
    const grant: ServiceGrant | undefined = row
      ? {
          tenantId: actor.tenantId,
          businessGroupId,
          status: row.status as ServiceGrant["status"],
          validFrom: new Date(row.valid_from as string),
          validUntil: row.valid_until ? new Date(row.valid_until as string) : undefined,
          assignedUserIds: (row.assigned_user_ids as string[]) ?? [],
        }
      : undefined;
    const decision = authorize({
      actorUserId: actor.userId,
      tenantId: actor.tenantId,
      permission,
      membership: actor.membership,
      businessGroupId,
      grant,
      now: new Date(),
    });
    if (!decision.allowed) {
      if (decision.reason === "permission_not_granted" || decision.reason.startsWith("membership")) {
        throw forbidden();
      }
      throw notFound();
    }
  }

  function authorizeTenant(actor: Actor, permission: Permission): void {
    const decision = authorize({
      actorUserId: actor.userId,
      tenantId: actor.tenantId,
      permission,
      membership: actor.membership,
      now: new Date(),
    });
    if (!decision.allowed) throw forbidden();
  }

  /** Idempotency-Key replay protection for create endpoints. */
  async function idempotencyCheck(
    client: Client,
    actor: Actor,
    req: IncomingMessage,
    operation: string,
    body: Record<string, unknown>,
  ): Promise<{ key: string; existingResourceId?: string } | undefined> {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length === 0) return undefined;
    if (key.length > 200) throw badRequest("idempotency-key is too long");
    const fingerprint = createHash("sha256").update(JSON.stringify(body)).digest("hex");
    const { rows } = await client.query(
      "SELECT fingerprint, status, response_ref FROM idempotency_keys WHERE tenant_id = $1 AND key = $2",
      [actor.tenantId, key],
    );
    const existing = rows[0] as Record<string, unknown> | undefined;
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw conflict("idempotency-key was already used with a different request");
      }
      if (existing.status === "completed" && existing.response_ref) {
        return { key, existingResourceId: existing.response_ref as string };
      }
      throw conflict("a request with this idempotency-key is already in progress");
    }
    await client.query(
      `INSERT INTO idempotency_keys (tenant_id, key, operation, fingerprint, expires_at)
       VALUES ($1, $2, $3, $4, now() + interval '24 hours')`,
      [actor.tenantId, key, operation, fingerprint],
    );
    return { key };
  }

  async function idempotencyComplete(
    client: Client,
    actor: Actor,
    state: { key: string } | undefined,
    resourceId: string,
  ): Promise<void> {
    if (!state) return;
    await client.query(
      "UPDATE idempotency_keys SET status = 'completed', response_ref = $3, updated_at = now() WHERE tenant_id = $1 AND key = $2",
      [actor.tenantId, state.key, resourceId],
    );
  }

  // ---- clients (business group + legal entity + service grant) --------

  async function clients(
    method: string,
    seg: string[],
    actor: Actor,
    body: Record<string, unknown>,
    requestId: string,
    req: IncomingMessage,
  ) {
    if (method === "GET" && seg.length === 1) {
      authorizeTenant(actor, "tenant.read");
      const rows = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        const { rows: groups } = await client.query(
          `SELECT g.id, g.name, g.status, g.created_at,
                  (SELECT count(*)::int FROM legal_entities e
                    WHERE e.tenant_id = g.tenant_id AND e.business_group_id = g.id) AS entity_count
           FROM business_groups g WHERE g.tenant_id = $1 ORDER BY g.created_at`,
          [actor.tenantId],
        );
        const visible: unknown[] = [];
        for (const group of groups as Record<string, unknown>[]) {
          try {
            await authorizeClient(client, actor, "client.read", group.id as string);
            visible.push(clientJson(group));
          } catch {
            // Not in this actor's client scope: omit, never leak.
          }
        }
        return visible;
      });
      return { status: 200, body: { clients: rows } };
    }

    if (method === "POST" && seg.length === 1) {
      authorizeTenant(actor, "tenant.read");
      const name = requireString(body.name, "name");
      const legalName = requireString(body.legalName ?? body.name, "legalName");
      const countryCode = requireString(body.countryCode ?? "SA", "countryCode", 2).toUpperCase();
      if (!/^[A-Z]{2}$/.test(countryCode)) throw badRequest("countryCode must be ISO 3166-1 alpha-2");
      const created = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        // Creating a client needs the write role; the grant is created here.
        if (!["owner", "admin", "accountant"].includes(actor.membership.role)) throw forbidden();
        const idem = await idempotencyCheck(client, actor, req, "client.create", body);
        if (idem?.existingResourceId) return { id: idem.existingResourceId, replayed: true };
        const { rows: groupRows } = await client.query(
          "INSERT INTO business_groups (tenant_id, name) VALUES ($1, $2) RETURNING id, name, status, created_at",
          [actor.tenantId, name],
        );
        const group = groupRows[0] as Record<string, unknown>;
        const { rows: entityRows } = await client.query(
          `INSERT INTO legal_entities (tenant_id, business_group_id, legal_name, country_code)
           VALUES ($1, $2, $3, $4) RETURNING id, legal_name, country_code, status`,
          [actor.tenantId, group.id, legalName, countryCode],
        );
        await client.query(
          `INSERT INTO service_relationships (tenant_id, business_group_id, valid_from)
           VALUES ($1, $2, now())`,
          [actor.tenantId, group.id],
        );
        await idempotencyComplete(client, actor, idem, group.id as string);
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: "client.created",
          resourceType: "business_group", resourceId: group.id as string, requestId,
        });
        return { ...clientJson(group), legalEntities: entityRows.map(entityJson) };
      });
      return { status: 201, body: created };
    }

    const clientId = requireUuid(seg[1], "client id");

    if (seg.length === 2 && method === "GET") {
      const detail = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "client.read", clientId);
        const { rows } = await client.query(
          "SELECT id, name, status, created_at FROM business_groups WHERE tenant_id = $1 AND id = $2",
          [actor.tenantId, clientId],
        );
        if (!rows[0]) throw notFound();
        const { rows: entities } = await client.query(
          "SELECT id, legal_name, country_code, status FROM legal_entities WHERE tenant_id = $1 AND business_group_id = $2 ORDER BY created_at",
          [actor.tenantId, clientId],
        );
        return { ...clientJson(rows[0] as Record<string, unknown>), legalEntities: entities.map(entityJson) };
      });
      return { status: 200, body: detail };
    }

    if (seg.length === 2 && method === "PATCH") {
      const updated = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "client.write", clientId);
        const name = optionalString(body.name, "name");
        const status = body.status === undefined
          ? undefined
          : requireEnum(body.status, "status", ["active", "archived"] as const);
        const { rows } = await client.query(
          `UPDATE business_groups SET name = COALESCE($3, name), status = COALESCE($4, status),
                  updated_at = now()
           WHERE tenant_id = $1 AND id = $2 RETURNING id, name, status, created_at`,
          [actor.tenantId, clientId, name ?? null, status ?? null],
        );
        if (!rows[0]) throw notFound();
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: "client.updated",
          resourceType: "business_group", resourceId: clientId, requestId,
        });
        return clientJson(rows[0] as Record<string, unknown>);
      });
      return { status: 200, body: updated };
    }

    if (seg.length === 2 && method === "DELETE") {
      await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "client.write", clientId);
        const { rowCount } = await client.query(
          "UPDATE business_groups SET status = 'archived', updated_at = now() WHERE tenant_id = $1 AND id = $2",
          [actor.tenantId, clientId],
        );
        if (!rowCount) throw notFound();
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: "client.archived",
          resourceType: "business_group", resourceId: clientId, requestId,
        });
      });
      return { status: 200, body: { ok: true, archived: true } };
    }

    if (seg.length === 3 && seg[2] === "tax-registrations") {
      return taxRegistrations(method, clientId, actor, body, requestId);
    }
    throw notFound();
  }

  async function taxRegistrations(
    method: string,
    clientId: string,
    actor: Actor,
    body: Record<string, unknown>,
    requestId: string,
  ) {
    if (method === "GET") {
      const rows = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "registration.read", clientId);
        const { rows: regs } = await client.query(
          `SELECT r.id, r.legal_entity_id, r.country_code, r.registration_type,
                  r.identifier_last4, r.status, r.effective_from, r.effective_until,
                  r.authorization_expires_at, r.version, r.created_at
           FROM tax_registrations r
           JOIN legal_entities e ON e.tenant_id = r.tenant_id AND e.id = r.legal_entity_id
           WHERE r.tenant_id = $1 AND e.business_group_id = $2 ORDER BY r.created_at`,
          [actor.tenantId, clientId],
        );
        return regs.map(registrationJson);
      });
      return { status: 200, body: { taxRegistrations: rows } };
    }
    if (method === "POST") {
      const legalEntityId = requireUuid(body.legalEntityId, "legalEntityId");
      const countryCode = requireString(body.countryCode ?? "SA", "countryCode", 2).toUpperCase();
      if (!/^[A-Z]{2}$/.test(countryCode)) throw badRequest("countryCode must be ISO 3166-1 alpha-2");
      const registrationType = requireString(body.registrationType ?? "vat", "registrationType", 50);
      const identifier = requireString(body.identifier, "identifier", 50);
      const digest = taxIdentifierDigest(identifier, config.taxIdPepper);
      if (digest.normalized.length < 5 || digest.normalized.length > 30 || !/^[A-Z0-9]+$/.test(digest.normalized)) {
        throw badRequest("identifier format is not recognized");
      }
      const effectiveFrom = body.effectiveFrom ? requireDate(body.effectiveFrom, "effectiveFrom") : new Date();
      const created = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "registration.write", clientId);
        const { rows: entities } = await client.query(
          "SELECT id FROM legal_entities WHERE tenant_id = $1 AND id = $2 AND business_group_id = $3",
          [actor.tenantId, legalEntityId, clientId],
        );
        if (!entities[0]) throw notFound();
        try {
          const { rows } = await client.query(
            `INSERT INTO tax_registrations
               (tenant_id, legal_entity_id, country_code, registration_type,
                identifier_hash, identifier_last4, status, effective_from)
             VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7)
             RETURNING id, legal_entity_id, country_code, registration_type,
                       identifier_last4, status, effective_from, effective_until,
                       authorization_expires_at, version, created_at`,
            [actor.tenantId, legalEntityId, countryCode, registrationType, digest.hash, digest.last4, effectiveFrom],
          );
          const reg = rows[0] as Record<string, unknown>;
          await audit(client, {
            tenantId: actor.tenantId, actorUserId: actor.userId, action: "registration.created",
            resourceType: "tax_registration", resourceId: reg.id as string, requestId,
          });
          return registrationJson(reg);
        } catch (error) {
          if ((error as { code?: string }).code === "23505") {
            throw conflict("this tax registration already exists for the tenant");
          }
          throw error;
        }
      });
      return { status: 201, body: created };
    }
    throw notFound();
  }

  // ---- invoices --------------------------------------------------------

  async function invoices(
    method: string,
    seg: string[],
    url: URL,
    actor: Actor,
    body: Record<string, unknown>,
    requestId: string,
    req: IncomingMessage,
  ) {
    if (method === "GET" && seg.length === 1) {
      const state = url.searchParams.get("state");
      const groupId = url.searchParams.get("businessGroupId");
      if (state && !["draft", "validating", "pending_submission", "cleared", "reported", "rejected", "failed"].includes(state)) {
        throw badRequest("state filter is not a known invoice state");
      }
      if (groupId && !isUuid(groupId)) throw badRequest("businessGroupId must be a UUID");
      const rows = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        const { rows: found } = await client.query(
          `SELECT id, business_group_id, legal_entity_id, document_type, state, currency,
                  subtotal_minor, tax_minor, total_minor, issue_at, version, created_at
           FROM invoices WHERE tenant_id = $1
             AND ($2::invoice_state IS NULL OR state = $2)
             AND ($3::uuid IS NULL OR business_group_id = $3)
           ORDER BY issue_at DESC LIMIT 200`,
          [actor.tenantId, state, groupId],
        );
        const visible: unknown[] = [];
        for (const invoice of found as Record<string, unknown>[]) {
          try {
            await authorizeClient(client, actor, "invoice.read", invoice.business_group_id as string);
            visible.push(invoiceJson(invoice));
          } catch {
            // Outside client scope: omit.
          }
        }
        return visible;
      });
      return { status: 200, body: { invoices: rows } };
    }

    if (method === "POST" && seg.length === 1) {
      const businessGroupId = requireUuid(body.businessGroupId, "businessGroupId");
      const legalEntityId = requireUuid(body.legalEntityId, "legalEntityId");
      const branchId = body.branchId ? requireUuid(body.branchId, "branchId") : null;
      const taxRegistrationId = body.taxRegistrationId
        ? requireUuid(body.taxRegistrationId, "taxRegistrationId")
        : null;
      const documentType = requireString(body.documentType ?? "tax_invoice", "documentType", 50);
      const currency = requireString(body.currency ?? "SAR", "currency", 3).toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) throw badRequest("currency must be ISO 4217 alpha-3");
      const issueAt = body.issueAt ? requireDate(body.issueAt, "issueAt") : new Date();
      const sourceTimezone = requireString(body.sourceTimezone ?? "Asia/Riyadh", "sourceTimezone", 60);
      if (!Array.isArray(body.lines) || body.lines.length === 0 || body.lines.length > 200) {
        throw badRequest("lines must be a non-empty array (max 200)");
      }
      const lines: InvoiceLineInput[] = body.lines.map((raw, index) => {
        const line = (raw ?? {}) as Record<string, unknown>;
        return {
          description: requireString(line.description, `lines[${index}].description`, 300),
          quantityScaled: requireQuantityScaled(line.quantity ?? 1, `lines[${index}].quantity`),
          unitPriceMinor: requireMinor(line.unitPriceMinor, `lines[${index}].unitPriceMinor`),
          taxMinor: line.taxMinor === undefined ? 0n : requireMinor(line.taxMinor, `lines[${index}].taxMinor`),
        };
      });
      const totals = computeInvoiceTotals(lines);
      const created = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        await authorizeClient(client, actor, "invoice.write", businessGroupId);
        const { rows: entities } = await client.query(
          "SELECT id FROM legal_entities WHERE tenant_id = $1 AND id = $2 AND business_group_id = $3",
          [actor.tenantId, legalEntityId, businessGroupId],
        );
        if (!entities[0]) throw notFound();
        if (taxRegistrationId) {
          const { rows: regs } = await client.query(
            "SELECT id FROM tax_registrations WHERE tenant_id = $1 AND id = $2 AND legal_entity_id = $3",
            [actor.tenantId, taxRegistrationId, legalEntityId],
          );
          if (!regs[0]) throw notFound();
        }
        const idem = await idempotencyCheck(client, actor, req, "invoice.create", body);
        if (idem?.existingResourceId) return { id: idem.existingResourceId, replayed: true };
        const { rows } = await client.query(
          `INSERT INTO invoices
             (tenant_id, business_group_id, legal_entity_id, branch_id, tax_registration_id,
              document_type, state, currency, subtotal_minor, tax_minor, total_minor,
              issue_at, source_timezone)
           VALUES ($1,$2,$3,$4,$5,$6,'draft',$7,$8,$9,$10,$11,$12)
           RETURNING id, business_group_id, legal_entity_id, document_type, state, currency,
                     subtotal_minor, tax_minor, total_minor, issue_at, version, created_at`,
          [
            actor.tenantId, businessGroupId, legalEntityId, branchId, taxRegistrationId,
            documentType, currency, totals.subtotalMinor.toString(), totals.taxMinor.toString(),
            totals.totalMinor.toString(), issueAt, sourceTimezone,
          ],
        );
        const invoice = rows[0] as Record<string, unknown>;
        for (const [index, line] of lines.entries()) {
          await client.query(
            `INSERT INTO invoice_lines
               (tenant_id, invoice_id, position, description, quantity,
                unit_price_minor, tax_minor, total_minor, currency)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [
              actor.tenantId, invoice.id, index, line.description,
              (Number(line.quantityScaled) / 1_000_000).toString(),
              line.unitPriceMinor.toString(), line.taxMinor.toString(),
              totals.lineTotalsMinor[index].toString(), currency,
            ],
          );
        }
        await idempotencyComplete(client, actor, idem, invoice.id as string);
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: "invoice.created",
          resourceType: "invoice", resourceId: invoice.id as string, requestId,
        });
        return invoiceJson(invoice);
      });
      return { status: 201, body: created };
    }

    const invoiceId = requireUuid(seg[1], "invoice id");
    if (seg.length !== 2) throw notFound();

    const loadInvoice = async (client: Client) => {
      const { rows } = await client.query(
        `SELECT id, business_group_id, legal_entity_id, branch_id, tax_registration_id,
                document_type, state, currency, subtotal_minor, tax_minor, total_minor,
                issue_at, source_timezone, version, created_at
         FROM invoices WHERE tenant_id = $1 AND id = $2`,
        [actor.tenantId, invoiceId],
      );
      if (!rows[0]) throw notFound();
      return rows[0] as Record<string, unknown>;
    };

    if (method === "GET") {
      const detail = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        const invoice = await loadInvoice(client);
        await authorizeClient(client, actor, "invoice.read", invoice.business_group_id as string);
        const { rows: lines } = await client.query(
          `SELECT position, description, quantity, unit_price_minor, tax_minor, total_minor, currency
           FROM invoice_lines WHERE tenant_id = $1 AND invoice_id = $2 ORDER BY position`,
          [actor.tenantId, invoiceId],
        );
        return { ...invoiceJson(invoice), lines: lines.map(lineJson) };
      });
      return { status: 200, body: detail };
    }

    if (method === "PATCH") {
      const nextState = requireEnum(body.state, "state", MANUAL_INVOICE_STATES);
      const updated = await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        const invoice = await loadInvoice(client);
        await authorizeClient(client, actor, "invoice.write", invoice.business_group_id as string);
        const from = invoice.state as InvoiceState;
        if (from !== nextState && !canTransitionInvoice(from, nextState)) {
          throw conflict(`invoice cannot move from ${from} to ${nextState}`);
        }
        const { rows } = await client.query(
          `UPDATE invoices SET state = $3, version = version + 1, updated_at = now()
           WHERE tenant_id = $1 AND id = $2
           RETURNING id, business_group_id, legal_entity_id, document_type, state, currency,
                     subtotal_minor, tax_minor, total_minor, issue_at, version, created_at`,
          [actor.tenantId, invoiceId, nextState],
        );
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: `invoice.state.${nextState}`,
          resourceType: "invoice", resourceId: invoiceId, requestId,
        });
        return invoiceJson(rows[0] as Record<string, unknown>);
      });
      return { status: 200, body: updated };
    }

    if (method === "DELETE") {
      await withTenant(config.pool, actor.tenantId, actor.userId, async (client) => {
        const invoice = await loadInvoice(client);
        await authorizeClient(client, actor, "invoice.write", invoice.business_group_id as string);
        if (invoice.state !== "draft") throw conflict("only draft invoices can be deleted");
        await client.query("DELETE FROM invoices WHERE tenant_id = $1 AND id = $2", [actor.tenantId, invoiceId]);
        await audit(client, {
          tenantId: actor.tenantId, actorUserId: actor.userId, action: "invoice.deleted",
          resourceType: "invoice", resourceId: invoiceId, requestId,
        });
      });
      return { status: 200, body: { ok: true } };
    }
    throw notFound();
  }

  // ---- serialization ----------------------------------------------------

  function clientJson(row: Record<string, unknown>) {
    return {
      id: row.id,
      name: row.name,
      status: row.status,
      entityCount: row.entity_count ?? undefined,
      createdAt: iso(row.created_at),
    };
  }
  function entityJson(row: Record<string, unknown>) {
    return { id: row.id, legalName: row.legal_name, countryCode: row.country_code, status: row.status };
  }
  function registrationJson(row: Record<string, unknown>) {
    return {
      id: row.id,
      legalEntityId: row.legal_entity_id,
      countryCode: row.country_code,
      registrationType: row.registration_type,
      identifierLast4: row.identifier_last4,
      status: row.status,
      effectiveFrom: iso(row.effective_from),
      effectiveUntil: iso(row.effective_until),
      authorizationExpiresAt: iso(row.authorization_expires_at),
      version: row.version,
      createdAt: iso(row.created_at),
    };
  }
  function invoiceJson(row: Record<string, unknown>) {
    return {
      id: row.id,
      businessGroupId: row.business_group_id,
      legalEntityId: row.legal_entity_id,
      documentType: row.document_type,
      state: row.state,
      currency: row.currency,
      subtotalMinor: minorToJson(BigInt(row.subtotal_minor as string)),
      taxMinor: minorToJson(BigInt(row.tax_minor as string)),
      totalMinor: minorToJson(BigInt(row.total_minor as string)),
      issueAt: iso(row.issue_at),
      version: row.version,
      createdAt: iso(row.created_at),
    };
  }
  function lineJson(row: Record<string, unknown>) {
    return {
      position: row.position,
      description: row.description,
      quantity: row.quantity,
      unitPriceMinor: minorToJson(BigInt(row.unit_price_minor as string)),
      taxMinor: minorToJson(BigInt(row.tax_minor as string)),
      totalMinor: minorToJson(BigInt(row.total_minor as string)),
      currency: row.currency,
    };
  }
  function iso(value: unknown): string | null {
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : new Date(value as string).toISOString();
  }
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = chunk as Buffer;
    size += buffer.length;
    if (size > 256 * 1024) throw new HttpError(413, "payload_too_large", "Request body is too large");
    chunks.push(buffer);
  }
  if (size === 0) return {};
  try {
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw badRequest("JSON object body is required");
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw badRequest("Request body must be valid JSON");
  }
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(text);
}

function sendError(res: ServerResponse, error: unknown, requestId: string): void {
  if (res.headersSent) return;
  if (error instanceof HttpError) {
    sendJson(res, error.status, { error: { code: error.code, message: error.message, requestId } });
    return;
  }
  // Never leak internals (SQL, stack) to clients; log server-side only.
  console.error(`[${requestId}]`, error);
  sendJson(res, 500, { error: { code: "internal_error", message: "Internal server error", requestId } });
}
