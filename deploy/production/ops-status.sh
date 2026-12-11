#!/bin/bash
# Installed at /usr/local/bin/koleksiyonum-ops-status by install-ops.sh.
# Read-only summary of backup health, one KEY=value per line. Needs no sudo:
# the ubuntu group may read /var/backups/koleksiyonum.
set -uo pipefail
BACKUP_DIR=/var/backups/koleksiyonum
latest=$(ls -1t "$BACKUP_DIR"/production-*.dump 2>/dev/null | head -1)
if [[ -n $latest ]]; then
  echo "LATEST_BACKUP=$(basename "$latest")"
  echo "LATEST_BACKUP_AGE_HOURS=$(( ($(date +%s) - $(stat -c %Y "$latest")) / 3600 ))"
else
  echo 'LATEST_BACKUP=none'
  echo 'LATEST_BACKUP_AGE_HOURS=-1'
fi
echo "BACKUP_COUNT=$(ls -1 "$BACKUP_DIR"/production-*.dump 2>/dev/null | wc -l)"
for unit in backup restore-test; do
  key=$(echo "$unit" | tr 'a-z-' 'A-Z_')
  echo "${key}_RESULT=$(systemctl show -p Result --value "koleksiyonum-$unit.service" 2>/dev/null || echo unknown)"
  ts=$(systemctl show -p ExecMainExitTimestamp --value "koleksiyonum-$unit.service" 2>/dev/null)
  if [[ -n $ts && $ts != n/a ]]; then
    echo "${key}_LAST_DAYS=$(( ($(date +%s) - $(date -d "$ts" +%s)) / 86400 ))"
  else
    echo "${key}_LAST_DAYS=never"
  fi
done
echo "DISK_FREE_GB=$(df -BG --output=avail "$BACKUP_DIR" | tail -1 | tr -dc 0-9)"
