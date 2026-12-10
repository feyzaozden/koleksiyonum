#!/bin/bash
# Installed root-owned at /usr/local/sbin/koleksiyonum-release by install-ops.sh.
# Promotes the image that is running on the test site to the live site:
#   backup -> migrations -> backend swap -> health check (rollback on failure).
# Usage: koleksiyonum-release            (the image currently on the test site)
#        koleksiyonum-release <commit-sha>
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Root required: sudo koleksiyonum-release'; exit 1; }
BASE=/home/ubuntu/koleksiyonum-staging
PROD_BACKEND=koleksiyonum-production-backend-1

# Never run while a test-site deployment is swapping images, nor twice at once.
exec 9>/run/lock/koleksiyonum-staging-deploy.lock
flock -w 600 9
exec 7>/run/lock/koleksiyonum-production-release.lock
flock -n 7 || { echo 'Another release is running'; exit 1; }

cd "$BASE"
[[ -f compose.production.yaml && -f .env.production.local ]] || { echo "Production files missing in $BASE"; exit 1; }

if [[ $# == 1 ]]; then
  [[ $1 =~ ^[0-9a-f]{40}$ ]] || { echo 'Expected a 40-character commit SHA'; exit 1; }
  image="koleksiyonum-backend:sha-$1"
else
  [[ -f .deployed-image ]] || { echo 'Test site has no deployed image marker'; exit 1; }
  image=$(cat .deployed-image)
fi
[[ $image =~ ^koleksiyonum-backend:sha-([0-9a-f]{40})$ ]] || { echo "Invalid image: $image"; exit 1; }
sha=${BASH_REMATCH[1]}
docker image inspect "$image" > /dev/null 2>&1 || { echo "Image $image is not on this server"; exit 1; }

current=$(docker inspect --format '{{.Config.Image}}' "$PROD_BACKEND" 2>/dev/null || echo none)
echo "Live site now : $current"
echo "Will release  : $image"
if [[ $current == "$image" ]]; then
  echo 'The live site already runs this version. Nothing to do.'
  echo "RELEASED_SHA=$sha"
  exit 0
fi

compose() { BACKEND_IMAGE="$1" docker compose -f compose.production.yaml --env-file .env.production.local "${@:2}"; }
compose "$image" config --quiet

echo '1/4 Backup'
/usr/local/sbin/koleksiyonum-backup pre-release

previous=$(docker inspect --format '{{.Image}}' "$PROD_BACKEND")
docker tag "$previous" koleksiyonum-backend:production-rollback

echo '2/4 Migrations'
# Fails before the swap if a migration fails. Migrations are not undone automatically;
# the pre-release backup above is the way back.
compose "$image" --profile tools run --rm --no-deps migrate

echo '3/4 Backend swap'
if ! compose "$image" up -d --no-build --no-deps --wait --wait-timeout 120 backend; then
  echo 'Health check failed. Restoring the previous backend (database is not rolled back).'
  compose koleksiyonum-backend:production-rollback up -d --no-build --no-deps --wait --wait-timeout 120 backend
  exit 1
fi

echo '4/4 Public check'
ok=false
for _ in 1 2 3 4 5; do
  if curl --fail --silent --max-time 20 https://koleksiyonum.com.tr/health/db | grep -q '"connected"'; then ok=true; break; fi
  sleep 5
done
umask 077
printf '%s\n' "$image" > .production-image.next
mv -f .production-image.next .production-image
if [[ $ok != true ]]; then
  echo 'WARNING: backend is healthy inside the server but https://koleksiyonum.com.tr/health/db did not answer. Check Caddy/DNS.'
  exit 2
fi
echo "Released to https://koleksiyonum.com.tr"
echo "RELEASED_SHA=$sha"
