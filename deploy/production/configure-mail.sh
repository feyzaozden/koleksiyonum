#!/bin/bash
# Run interactively on the VPS. Credentials are entered without echo and never passed as arguments.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Use sudo bash deploy/production/configure-mail.sh'; exit 1; }
cd /home/ubuntu/koleksiyonum-staging
test -f .env.production.local
test -f .deployed-image

read -r -s -p 'Resend API key (hidden): ' api_key
printf '\n'
read -r -p 'Verified sender [noreply@koleksiyonum.com.tr]: ' sender
sender=${sender:-noreply@koleksiyonum.com.tr}
[[ $api_key =~ ^re_[A-Za-z0-9_-]+$ ]] || { echo 'Invalid API key format'; exit 1; }
email_pattern='^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
[[ $sender =~ $email_pattern ]] || { echo 'Invalid sender email'; exit 1; }

umask 077
temp_env=$(mktemp .env.production.XXXXXX.local)
trap 'rm -f "$temp_env"' EXIT
grep -vE '^(MAIL_MODE|RESEND_API_KEY|MAIL_FROM|MAIL_TEST_RECIPIENTS|MAIL_ALLOW_ALL_RECIPIENTS)=' .env.production.local > "$temp_env"
printf 'MAIL_MODE=resend\nRESEND_API_KEY=%s\nMAIL_FROM=%s\nMAIL_TEST_RECIPIENTS=\nMAIL_ALLOW_ALL_RECIPIENTS=true\n' \
  "$api_key" "$sender" >> "$temp_env"
unset api_key sender

export BACKEND_IMAGE
BACKEND_IMAGE=$(cat .deployed-image)
[[ $BACKEND_IMAGE =~ ^koleksiyonum-backend:sha-[0-9a-f]{40}$ ]] || { echo 'Invalid image marker'; exit 1; }
compose() { docker compose -f compose.production.yaml --env-file "$temp_env" "$@"; }
compose config --quiet
cp -p .env.production.local .env.mail-previous.local
mv "$temp_env" .env.production.local
if ! docker compose -f compose.production.yaml --env-file .env.production.local up -d --no-build --no-deps --wait backend; then
  cp -p .env.mail-previous.local .env.production.local
  docker compose -f compose.production.yaml --env-file .env.production.local up -d --no-build --no-deps --wait backend
  echo 'Mail configuration failed; previous environment restored.'
  exit 1
fi
rm -f .env.mail-previous.local
echo 'Production mail settings loaded. The public domain route is still not enabled; email links cannot be tested until routing is configured.'
