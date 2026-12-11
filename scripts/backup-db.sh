#!/usr/bin/env bash
#
# Nightly Postgres backup for My List.
#
#   ./scripts/backup-db.sh
#
# Environment overrides:
#   DB_HOST (localhost) DB_PORT (5432) DB_NAME (mylist)
#   DB_USERNAME (mylist) DB_PASSWORD (mylist)
#   BACKUP_DIR ($HOME/mylist-backups) RETENTION_DAYS (14)
#
# Cron example (daily at 02:00):
#   0 2 * * * /home/wande/Desktop/workspace/my_list/scripts/backup-db.sh >> "$HOME/mylist-backup.log" 2>&1

set -euo pipefail

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-mylist}"
DB_USERNAME="${DB_USERNAME:-mylist}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/mylist-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

export PGPASSWORD="${DB_PASSWORD:-mylist}"

mkdir -p "$BACKUP_DIR"

timestamp="$(date +%Y%m%d-%H%M%S)"
target="$BACKUP_DIR/${DB_NAME}-${timestamp}.sql.gz"

pg_dump \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --username="$DB_USERNAME" \
  --dbname="$DB_NAME" \
  --no-owner \
  --clean \
  --if-exists \
  | gzip > "$target"

# Drop backups older than the retention window.
find "$BACKUP_DIR" -name "${DB_NAME}-*.sql.gz" -type f -mtime +"$RETENTION_DAYS" -delete

echo "Backup written: $target ($(du -h "$target" | cut -f1))"
