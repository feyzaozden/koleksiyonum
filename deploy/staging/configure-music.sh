#!/bin/bash
# Key travels on stdin, never in command arguments or logs.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Use sudo bash deploy/staging/configure-music.sh'; exit 1; }
exec 9>/run/lock/koleksiyonum-staging-deploy.lock
flock -w 600 9
cd /home/ubuntu/koleksiyonum-staging
test -f .env.staging.local
grep -q 'YOUTUBE_API_KEY:' compose.staging.yaml
export BACKEND_IMAGE
BACKEND_IMAGE=$(cat .deployed-image)
[[ $BACKEND_IMAGE =~ ^koleksiyonum-backend:sha-[0-9a-f]{40}$ ]] || exit 1
if [[ -t 0 ]]; then read -r -s -p 'YouTube API key (hidden): ' token; printf '\n'; else read -r token; fi
token=${token%$'\r'}
[[ $token =~ ^[A-Za-z0-9_-]{25,150}$ ]] || { echo 'Invalid key format'; exit 1; }
umask 077
temp_env=$(mktemp .env.music.XXXXXX.local)
trap 'rm -f "$temp_env"' EXIT
grep -v '^YOUTUBE_API_KEY=' .env.staging.local > "$temp_env"
printf 'YOUTUBE_API_KEY=%s\n' "$token" >> "$temp_env"
unset token
docker compose -f compose.staging.yaml --env-file "$temp_env" config --quiet
cp -p .env.staging.local .env.music-previous.local
mv "$temp_env" .env.staging.local
if ! docker compose -f compose.staging.yaml --env-file .env.staging.local up -d --no-build --no-deps --wait backend; then
 cp -p .env.music-previous.local .env.staging.local
 docker compose -f compose.staging.yaml --env-file .env.staging.local up -d --no-build --no-deps --wait backend
 echo 'Configuration failed; previous environment restored.'
 exit 1
fi
echo 'Music configuration loaded.'
