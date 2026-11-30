#!/usr/bin/env bash
# Explicit operator action only. Never run automatically during deployment.
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then echo 'Run with sudo.' >&2; exit 1; fi
cd /home/ubuntu/koleksiyonum-staging
read -r -p 'Verified staging account email: ' account_email
if [[ ! "$account_email" =~ ^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]]; then echo 'Invalid email.' >&2; exit 1; fi
docker compose -f compose.staging.yaml --env-file .env.staging.local exec -T db \
 psql -X -v ON_ERROR_STOP=1 -U collection_admin -d collection_dev --set=account_email="$account_email" <<'SQL'
BEGIN;
CREATE TEMP TABLE admin_target ON COMMIT DROP AS
 SELECT u.id FROM accounts.users u
 WHERE lower(u.email)=lower(:'account_email') AND u.email_verified_at IS NOT NULL AND u.disabled_at IS NULL;
DO $$ BEGIN
 IF (SELECT count(*) FROM admin_target)<>1 THEN RAISE EXCEPTION 'Exactly one verified, enabled staging account is required.'; END IF;
END $$;
INSERT INTO collection.admins(user_id) SELECT id FROM admin_target ON CONFLICT DO NOTHING;
SELECT p.id,p.username,'admin enabled' AS result FROM collection.profiles p JOIN admin_target t ON t.id=p.id;
COMMIT;
SQL
