import { describe, expect, it } from "vitest";

/**
 * RLS tenant-isolation integration test. Runs only when
 * SANDI_INTEGRATION_DATABASE_URL points at a migrated synthetic database
 * (role sandi_app). Example:
 *   SANDI_INTEGRATION_DATABASE_URL=postgres://sandi_app:...@localhost:5432/sandi_dev \
 *     pnpm vitest run backend/server/rls.integration.test.ts
 */
const url = process.env.SANDI_INTEGRATION_DATABASE_URL;
const TENANT_A = "11111111-1111-4111-8111-111111111111";
const TENANT_B = "22222222-2222-4222-8222-222222222222";
const ACTOR = "33333333-3333-4333-8333-333333333333";

describe.skipIf(!url)("RLS tenant isolation (integration)", () => {
  it("hides other tenants and blocks cross-tenant writes", async () => {
    const pg = (await import("pg")).default;
    const pool = new pg.Pool({ connectionString: url });
    const asTenant = async <T>(tenantId: string, fn: (c: import("pg").PoolClient) => Promise<T>): Promise<T> => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // No-op when already connected as sandi_app; makes the test
        // meaningful even through a superuser test harness connection.
        await client.query("SET LOCAL ROLE sandi_app");
        await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
        await client.query("SELECT set_config('app.actor_id', $1, true)", [ACTOR]);
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    };
    try {
      await asTenant(TENANT_A, async (c) => {
        await c.query(
          "INSERT INTO tenants (id, name, slug) VALUES ($1, 'RLS A', 'rls-a') ON CONFLICT (id) DO NOTHING",
          [TENANT_A],
        );
        await c.query(
          "INSERT INTO business_groups (tenant_id, name) VALUES ($1, 'A client')",
          [TENANT_A],
        );
      });
      const seenByB = await asTenant(TENANT_B, async (c) => {
        const { rows } = await c.query("SELECT id FROM business_groups WHERE tenant_id = $1", [TENANT_A]);
        return rows;
      });
      expect(seenByB).toHaveLength(0);
      await expect(
        asTenant(TENANT_B, (c) =>
          c.query("INSERT INTO business_groups (tenant_id, name) VALUES ($1, 'evil')", [TENANT_A]),
        ),
      ).rejects.toThrow(/row-level security/i);
    } finally {
      await pool.end();
    }
  });
});
