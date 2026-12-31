#!/bin/bash
# Installed root-owned at /usr/local/sbin/koleksiyonum-cleanup by install-ops.sh; runs every night.
# Removes old site versions (koleksiyonum-backend:sha-<commit> images). Always keeps:
#   - images used by any container, running or stopped (live and test site)
#   - the images selected for the live and test site, and every other tag (rollback tags etc.)
#   - the newest $KEEP versions
# Never touches databases, volumes, backups or other images.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Root required: sudo koleksiyonum-cleanup'; exit 1; }
BASE=/home/ubuntu/koleksiyonum-staging
REPO=koleksiyonum-backend
KEEP=5

# Never run while a deployment or release is swapping images.
exec 9>/run/lock/koleksiyonum-staging-deploy.lock
flock -w 600 9

# If any of these lookups fails the script stops before deleting anything.
containers=$(docker ps -aq)
[[ -n $containers ]] || { echo 'No containers found; nothing was removed.'; exit 1; }
used=$(docker inspect --format '{{.Image}}' $containers)
list=$(docker images "$REPO" --no-trunc --format '{{.Tag}} {{.ID}}') # newest first
selected=$(cat "$BASE/.deployed-image" "$BASE/.production-image" 2>/dev/null || true)

keep_ids=" $(echo $used) "
while read -r tag id; do
  [[ $tag =~ ^sha-[0-9a-f]{40}$ ]] || keep_ids+="$id "
done <<< "$list"

seen=0 removed=0 kept=0
while read -r tag id; do
  [[ $tag =~ ^sha-[0-9a-f]{40}$ ]] || continue
  seen=$((seen + 1))
  if (( seen <= KEEP )) || [[ $keep_ids == *" $id "* ]] || grep -Fxq -- "$REPO:$tag" <<< "$selected"; then
    kept=$((kept + 1)); continue
  fi
  # No --force: Docker itself refuses to remove an image a container still uses.
  if docker image rm "$REPO:$tag" > /dev/null; then removed=$((removed + 1)); else echo "Could not remove $REPO:$tag"; fi
done <<< "$list"
echo "Old versions removed: $removed, kept: $kept"
echo "Free space: $(df -h --output=avail / | tail -1 | tr -d ' ')"
