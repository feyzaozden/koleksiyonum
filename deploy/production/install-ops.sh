#!/bin/bash
# Run once on the server (and again after these scripts change):
#   sudo bash ~/koleksiyonum-staging/deploy/production/install-ops.sh
# Installs koleksiyonum-backup, koleksiyonum-restore-test, koleksiyonum-release and
# koleksiyonum-cleanup, and systemd timers: live database backup every night at 03:30,
# old site versions removed at 05:00, restore drill on Sundays at 04:30 (Istanbul).
# Does not restart the application and does not touch the database.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Run with: sudo bash deploy/production/install-ops.sh'; exit 1; }
cd "$(dirname "$0")"
for f in backup.sh restore-test.sh release.sh ops-status.sh cleanup.sh; do bash -n "$f"; done

install -o root -g root -m 755 backup.sh /usr/local/sbin/koleksiyonum-backup
install -o root -g root -m 755 restore-test.sh /usr/local/sbin/koleksiyonum-restore-test
install -o root -g root -m 755 release.sh /usr/local/sbin/koleksiyonum-release
install -o root -g root -m 755 cleanup.sh /usr/local/sbin/koleksiyonum-cleanup
install -o root -g root -m 755 ops-status.sh /usr/local/bin/koleksiyonum-ops-status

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

cat > /etc/systemd/system/koleksiyonum-restore-test.service <<'UNIT'
[Unit]
Description=Koleksiyonum restore drill (newest backup into a throwaway container)
Requires=docker.service
After=docker.service koleksiyonum-backup.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/koleksiyonum-restore-test
UNIT

cat > /etc/systemd/system/koleksiyonum-restore-test.timer <<'UNIT'
[Unit]
Description=Weekly Koleksiyonum restore drill

[Timer]
OnCalendar=Sun *-*-* 04:30:00 Europe/Istanbul
Persistent=true

[Install]
WantedBy=timers.target
UNIT

cat > /etc/systemd/system/koleksiyonum-cleanup.service <<'UNIT'
[Unit]
Description=Remove old Koleksiyonum site versions (Docker images)
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/koleksiyonum-cleanup
UNIT

cat > /etc/systemd/system/koleksiyonum-cleanup.timer <<'UNIT'
[Unit]
Description=Nightly removal of old Koleksiyonum site versions

[Timer]
OnCalendar=*-*-* 05:00:00 Europe/Istanbul

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now koleksiyonum-backup.timer koleksiyonum-restore-test.timer koleksiyonum-cleanup.timer
install -d -o root -g ubuntu -m 750 /var/backups/koleksiyonum
echo 'Installed. Next runs:'
systemctl list-timers 'koleksiyonum-*' --no-pager | head -4
