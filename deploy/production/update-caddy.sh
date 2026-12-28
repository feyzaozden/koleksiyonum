#!/bin/bash
# Sunucudaki Caddy ayarını günceller. scripts/caddy.ps1 (npm run caddy) tarafından kopyalanıp çalıştırılır.
# Önce yeni dosyayı doğrular, eskisini yedekler; site yanıt vermezse eski ayara döner.
set -euo pipefail
new=${1:?Yeni Caddyfile yolu gerekli}
target=/home/ubuntu/koleksiyonum-staging/deploy/staging/Caddyfile
[[ -s $new && -f $target ]] || { echo 'Caddyfile bulunamadı'; exit 1; }
container=$(sudo docker ps --filter label=com.docker.compose.project=koleksiyonum-staging --filter label=com.docker.compose.service=caddy --format '{{.Names}}' | head -1)
[[ -n $container ]] || { echo 'Caddy çalışmıyor'; exit 1; }
if cmp -s "$new" "$target"; then echo 'Sunucudaki ayar zaten güncel.'; echo 'CADDY_OK'; exit 0; fi

echo '1/3 Doğrulama'
sudo docker exec -i "$container" sh -c 'cat > /tmp/Caddyfile.new && caddy validate --config /tmp/Caddyfile.new --adapter caddyfile' < "$new"
echo '2/3 Yedek ve yükleme'
backup="$target.yedek-$(date -u +%Y%m%d-%H%M%S)"
sudo cp -p "$target" "$backup"
reload() { sudo docker exec "$container" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; }
restore() { echo 'Sorun çıktı, eski ayara dönülüyor.'; sudo cp -p "$backup" "$target"; reload; exit 1; }
sudo cp "$new" "$target"
reload || restore
echo '3/3 Kontrol'
for host in koleksiyonum.com.tr test.koleksiyonum.com.tr; do
  ok=false
  for _ in 1 2 3 4 5; do
    if curl --fail --silent --max-time 15 "https://$host/health/db" | grep -q '"connected"'; then ok=true; break; fi
    sleep 3
  done
  [[ $ok == true ]] || restore
  echo "$host çalışıyor"
done
echo 'CADDY_OK'
