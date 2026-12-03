#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
if [ "$(id -u)" -ne 0 ]; then
  echo 'Run with: sudo sh deploy/production/start-db.sh'
  exit 1
fi
umask 077
if [ ! -f .env.production.local ]; then
  if docker volume inspect koleksiyonum-production_postgres_data >/dev/null 2>&1; then
    echo 'Production database volume exists but its environment file is missing. Restore the original file; do not generate new passwords.'
    exit 1
  fi
  command -v openssl >/dev/null
  admin_password=$(openssl rand -hex 32)
  app_password=$(openssl rand -hex 32)
  printf 'PROD_DB_ADMIN_PASSWORD=%s\nPROD_DB_APP_PASSWORD=%s\nAUTH_ORIGIN=https://koleksiyonum.com.tr\nAUTH_LOCAL_REGISTRATION=false\nMAIL_MODE=disabled\nMAIL_ALLOW_ALL_RECIPIENTS=false\n' \
    "$admin_password" "$app_password" > .env.production.local
  unset admin_password app_password
fi
chmod 600 .env.production.local
test -f .deployed-image
BACKEND_IMAGE=$(cat .deployed-image)
case "$BACKEND_IMAGE" in
  koleksiyonum-backend:sha-*) export BACKEND_IMAGE ;;
  *) echo 'Invalid deployed image marker'; exit 1 ;;
esac
compose() { docker compose -f compose.production.yaml --env-file .env.production.local "$@"; }
compose config --quiet
compose up -d --wait --wait-timeout 180 db
echo 'Production database container is ready. No live domain route is active.'
