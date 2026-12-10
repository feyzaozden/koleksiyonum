#!/bin/bash
# Installed root-owned at /usr/local/sbin/koleksiyonum-backup by install-ops.sh.
# Dumps the production database (profile photos and covers are stored in it) to
# /var/backups/koleksiyonum, verifies the dump and keeps the newest $KEEP files.
# Usage: koleksiyonum-backup [daily|pre-release|manual]
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Root required: sudo koleksiyonum-backup'; exit 1; }
label=${1:-manual}
[[ $label =~ ^(daily|pre-release|manual)$ ]] || { echo 'Label must be daily, pre-release or manual'; exit 1; }

DB_CONTAINER=koleksiyonum-production-db-1
BACKUP_DIR=/var/backups/koleksiyonum
KEEP=21

exec 8>/run/lock/koleksiyonum-backup.lock
flock -w 900 8

[[ $(docker inspect --format '{{.State.Running}}' "$DB_CONTAINER" 2>/dev/null) == true ]] \
  || { echo "Database container $DB_CONTAINER is not running"; exit 1; }

# The ubuntu user may read backups (to copy them off the server); nobody else.
install -d -o root -g ubuntu -m 750 "$BACKUP_DIR"
umask 027
stamp=$(date -u +%Y%m%d-%H%M%S)
final="$BACKUP_DIR/production-$stamp-$label.dump"
partial="$final.partial"
trap 'rm -f -- "$partial"' EXIT

# Custom format is compressed and restorable table by table.
docker exec "$DB_CONTAINER" pg_dump -U collection_admin -d collection_dev --format=custom --no-password > "$partial"
[[ -s $partial ]] || { echo 'Backup is empty'; exit 1; }
# A dump that pg_restore cannot list is unusable.
docker exec -i "$DB_CONTAINER" pg_restore --list < "$partial" > /dev/null

mv -- "$partial" "$final"
chgrp ubuntu "$final"
( cd "$BACKUP_DIR" && sha256sum -- "$(basename "$final")" > "$(basename "$final").sha256" && chgrp ubuntu "$(basename "$final").sha256" )
trap - EXIT

# Retention: keep the newest $KEEP dumps (with their checksums).
mapfile -t old < <(ls -1t "$BACKUP_DIR"/production-*.dump 2>/dev/null | tail -n +$((KEEP + 1)))
for file in "${old[@]}"; do rm -f -- "$file" "$file.sha256"; done

echo "Backup written: $final ($(du -h "$final" | cut -f1))"
echo "Free space in $BACKUP_DIR: $(df -h --output=avail "$BACKUP_DIR" | tail -1 | tr -d ' ')"
