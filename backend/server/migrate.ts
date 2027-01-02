/**
 * Applies backend migrations in order and (re)grants least-privilege
 * access to the API role. Connects as the database owner/admin
 * (DATABASE_ADMIN_URL); the API itself only ever uses DATABASE_URL
 * (role sandi_app: DML only, no DDL, no BYPASSRLS).
 *
 * Idempotent: applied migrations are recorded in sandi_migrations.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const adminUrl = process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL;
if (!adminUrl) {
  console.error("DATABASE_ADMIN_URL (or DATABASE_URL) is required");
  process.exit(1);
}
const appPassword = process.env.APP_DB_PASSWORD;
if (!appPassword || appPassword.includes("CHANGE_ME")) {
  console.error("APP_DB_PASSWORD must be set (password for the sandi_app role)");
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, "../../prisma/migrations");

const client = new pg.Client({ connectionString: adminUrl });
await client.connect();
try {
  // API role: login, no superuser/createdb/createrole/bypassrls.
  const { rows: roles } = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'sandi_app'");
  if (roles.length === 0) {
    await client.query(
      `CREATE ROLE sandi_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS
       PASSWORD ${client.escapeLiteral(appPassword)}`,
    );
    console.log("created role sandi_app");
  } else {
    await client.query(`ALTER ROLE sandi_app WITH LOGIN NOBYPASSRLS PASSWORD ${client.escapeLiteral(appPassword)}`);
  }

  await client.query(
    `CREATE TABLE IF NOT EXISTS sandi_migrations (
       name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`,
  );
  const { rows: applied } = await client.query("SELECT name FROM sandi_migrations");
  const done = new Set(applied.map((r: { name: string }) => r.name));

  const entries = (await readdir(migrationsDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  for (const name of entries) {
    if (done.has(name)) {
      console.log(`skip ${name} (already applied)`);
      continue;
    }
    const sql = await readFile(path.join(migrationsDir, name, "migration.sql"), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO sandi_migrations (name) VALUES ($1)", [name]);
      await client.query("COMMIT");
      console.log(`applied ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }

  // Least-privilege grants for the API role, refreshed every run so new
  // tables/functions from later migrations are covered.
  await client.query(`
    GRANT USAGE ON SCHEMA public TO sandi_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sandi_app;
    REVOKE ALL ON sandi_migrations FROM sandi_app;
    GRANT EXECUTE ON FUNCTION sandi_auth_lookup(text) TO sandi_app;
    GRANT EXECUTE ON FUNCTION sandi_login_memberships(uuid) TO sandi_app;
    GRANT EXECUTE ON FUNCTION sandi_session_lookup(text) TO sandi_app;
  `);
  console.log("grants refreshed for sandi_app");
} finally {
  await client.end();
}
