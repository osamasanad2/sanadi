#!/usr/bin/env bash
# Restore a backup created by scripts/backup.sh. DESTRUCTIVE: replaces
# current pilot data. Usage: scripts/restore.sh backups/sandi-....dump
set -euo pipefail
cd "$(dirname "$0")/.."
file="${1:?usage: scripts/restore.sh <backup.dump>}"
[ -f "$file" ] || { echo "not found: $file" >&2; exit 1; }
read -r -p "This REPLACES current pilot data with $file. Type RESTORE to continue: " confirm
[ "$confirm" = "RESTORE" ] || { echo "aborted"; exit 1; }
if docker compose ps db >/dev/null 2>&1; then
  docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < "$file"
elif [ -n "${DATABASE_ADMIN_URL:-}" ]; then
  pg_restore "$DATABASE_ADMIN_URL" --clean --if-exists "$file"
else
  echo "Start docker compose or set DATABASE_ADMIN_URL first." >&2; exit 1
fi
echo "restore complete. Restart the API and check GET /health."
