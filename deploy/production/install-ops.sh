#!/bin/bash
# Run once on the server (and again after these scripts change):
#   sudo bash ~/koleksiyonum-staging/deploy/production/install-ops.sh
# Installs koleksiyonum-backup, koleksiyonum-restore-test and koleksiyonum-release
# and a systemd timer that backs up the live database every night at 03:30 (Istanbul).
# Does not restart the application and does not touch the database.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Run with: sudo bash deploy/production/install-ops.sh'; exit 1; }
cd "$(dirname "$0")"
for f in backup.sh restore-test.sh release.sh; do bash -n "$f"; done

install -o root -g root -m 755 backup.sh /usr/local/sbin/koleksiyonum-backup
install -o root -g root -m 755 restore-test.sh /usr/local/sbin/koleksiyonum-restore-test
install -o root -g root -m 755 release.sh /usr/local/sbin/koleksiyonum-release

cat > /etc/systemd/system/koleksiyonum-backup.service <<'UNIT'
[Unit]
Description=Koleksiyonum production database backup
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/koleksiyonum-backup daily
UNIT

cat > /etc/systemd/system/koleksiyonum-backup.timer <<'UNIT'
[Unit]
Description=Nightly Koleksiyonum production database backup

[Timer]
OnCalendar=*-*-* 03:30:00 Europe/Istanbul
RandomizedDelaySec=10min
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now koleksiyonum-backup.timer
install -d -o root -g ubuntu -m 750 /var/backups/koleksiyonum
echo 'Installed. Next backup:'
systemctl list-timers koleksiyonum-backup.timer --no-pager | head -2
