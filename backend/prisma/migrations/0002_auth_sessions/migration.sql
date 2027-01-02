-- SANDI backend activation, migration 0002: password auth + sessions.
-- Passwords are stored only as scrypt hashes produced by the API server.
-- Session bearer tokens are stored only as SHA-256 hashes.
-- No authority (ZATCA/ETA) credential field is added anywhere.

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz(6) NOT NULL,
  revoked_at timestamptz(6),
  last_seen_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id, expires_at);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sessions_self ON sessions;
CREATE POLICY sessions_self ON sessions
  USING (user_id = sandi_current_actor())
  WITH CHECK (user_id = sandi_current_actor());

-- Narrow SECURITY DEFINER lookups for the pre-authentication steps that
-- cannot yet carry app.actor_id / app.tenant_id (login by email, session
-- token resolution, membership list for the login response). The owning
-- role is NOLOGIN + BYPASSRLS and can only read through these functions;
-- the API role gets EXECUTE only, never direct cross-tenant table access.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sandi_auth') THEN
    CREATE ROLE sandi_auth NOLOGIN BYPASSRLS;
  END IF;
END;
$$;
GRANT USAGE ON SCHEMA public TO sandi_auth;
GRANT SELECT ON users, memberships, tenants, sessions TO sandi_auth;

CREATE OR REPLACE FUNCTION sandi_auth_lookup(p_email text)
RETURNS TABLE (user_id uuid, email text, display_name text,
               password_hash text, status text)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT id, email, display_name, password_hash, status
  FROM users WHERE lower(email) = lower(p_email)
$$;

CREATE OR REPLACE FUNCTION sandi_login_memberships(p_user_id uuid)
RETURNS TABLE (tenant_id uuid, tenant_name text,
               role membership_role, status membership_status)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT m.tenant_id, t.name, m.role, m.status
  FROM memberships m JOIN tenants t ON t.id = m.tenant_id
  WHERE m.user_id = p_user_id AND m.status = 'active'
    AND (m.expires_at IS NULL OR m.expires_at > now())
  ORDER BY t.name
$$;

CREATE OR REPLACE FUNCTION sandi_session_lookup(p_token_hash text)
RETURNS TABLE (session_id uuid, user_id uuid,
               expires_at timestamptz, revoked_at timestamptz)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT id, user_id, expires_at, revoked_at
  FROM sessions WHERE token_hash = p_token_hash
$$;

ALTER FUNCTION sandi_auth_lookup(text) OWNER TO sandi_auth;
ALTER FUNCTION sandi_login_memberships(uuid) OWNER TO sandi_auth;
ALTER FUNCTION sandi_session_lookup(text) OWNER TO sandi_auth;
REVOKE ALL ON FUNCTION sandi_auth_lookup(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION sandi_login_memberships(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION sandi_session_lookup(text) FROM PUBLIC;
