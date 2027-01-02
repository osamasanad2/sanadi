#!/usr/bin/env bash
# Backup the pilot database to ./backups/sandi-<timestamp>.dump (mode 600).
# Run from backend/. Uses docker compose when available, else pg_dump
# with DATABASE_ADMIN_URL from the environment.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp="$(date +%Y%m%d-%H%M%S)"
out="backups/sandi-${stamp}.dump"
if docker compose ps db >/dev/null 2>&1; then
  docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$out"
elif [ -n "${DATABASE_ADMIN_URL:-}" ]; then
  pg_dump "$DATABASE_ADMIN_URL" -Fc -f "$out"
else
  echo "Start docker compose or set DATABASE_ADMIN_URL first." >&2; exit 1
fi
chmod 600 "$out"
echo "backup written: $out ($(du -h "$out" | cut -f1))"
echo "Copy it off this device; a backup on the same disk is not a backup."
