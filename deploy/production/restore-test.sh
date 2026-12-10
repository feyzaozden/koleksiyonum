#!/bin/bash
# Installed root-owned at /usr/local/sbin/koleksiyonum-restore-test by install-ops.sh.
# Restores the newest (or the given) backup into a throwaway PostgreSQL container
# with no network, prints table and row counts, then deletes the container.
# The production database is never touched.
# Usage: koleksiyonum-restore-test [/var/backups/koleksiyonum/production-....dump]
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Root required: sudo koleksiyonum-restore-test'; exit 1; }
BACKUP_DIR=/var/backups/koleksiyonum
dump=${1:-$(ls -1t "$BACKUP_DIR"/production-*.dump 2>/dev/null | head -1)}
[[ -n $dump && -f $dump && ! -L $dump ]] || { echo 'No backup found'; exit 1; }
if [[ -f $dump.sha256 ]]; then ( cd "$(dirname "$dump")" && sha256sum --quiet -c "$(basename "$dump").sha256" ); fi

name="koleksiyonum-restore-test-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --network none \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 16)" -e POSTGRES_DB=restore_test \
  postgres:17-bookworm > /dev/null

# The image first runs a socket-only init server and then restarts; waiting on TCP
# loopback only succeeds once the final server is up.
for _ in $(seq 1 90); do
  docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d restore_test > /dev/null 2>&1 && break
  sleep 1
done
docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d restore_test > /dev/null

# Roles referenced by policies and functions in the dump.
docker exec "$name" psql -U postgres -d restore_test -q -v ON_ERROR_STOP=1 \
  -c 'CREATE ROLE collection_admin NOLOGIN' -c 'CREATE ROLE collection_app NOLOGIN'

echo "Restoring $(basename "$dump") into a temporary container..."
docker exec -i "$name" pg_restore -U postgres -d restore_test --no-owner --no-privileges --exit-on-error < "$dump"
docker exec "$name" psql -U postgres -d restore_test -q -c 'ANALYZE' > /dev/null
docker exec "$name" psql -U postgres -d restore_test -P pager=off -c \
  "SELECT schemaname || '.' || relname AS tablo, n_live_tup AS satir FROM pg_stat_user_tables WHERE n_live_tup > 0 ORDER BY n_live_tup DESC"
tables=$(docker exec "$name" psql -U postgres -d restore_test -tA -c 'SELECT count(*) FROM pg_stat_user_tables')
echo "Restore test passed: $tables tables restored. Temporary container removed."
