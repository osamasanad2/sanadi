import pg from "pg";

export type Pool = pg.Pool;
export type Client = pg.PoolClient;

export function createPool(connectionString: string): Pool {
  return new pg.Pool({ connectionString, max: 10 });
}

/**
 * Runs fn in one transaction with the RLS context set transaction-locally.
 * Every tenant-owned query in this server goes through here, so PostgreSQL
 * row-level security sees the same tenant/actor the API authorized.
 */
export async function withTenant<T>(
  pool: Pool,
  tenantId: string,
  actorId: string,
  fn: (client: Client) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    await client.query("SELECT set_config('app.actor_id', $1, true)", [actorId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Transaction with only the actor context (session create/revoke). */
export async function withActor<T>(
  pool: Pool,
  actorId: string,
  fn: (client: Client) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.actor_id', $1, true)", [actorId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function audit(
  client: Client,
  entry: {
    tenantId: string;
    actorUserId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    requestId: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
       (tenant_id, actor_user_id, action, resource_type, resource_id, request_id)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [entry.tenantId, entry.actorUserId, entry.action, entry.resourceType, entry.resourceId, entry.requestId],
  );
}
