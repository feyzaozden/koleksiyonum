# Yerelde çalıştırma

VS Code'da Terminal → New Terminal aç ve yaz:

```powershell
npm run dev
```

Tarayıcıda **http://localhost:5173/collection-app** adresini aç ve örnek hesapla giriş yap:

- E-posta: `demo@koleksiyonum.test`
- Şifre: `Koleksiyon2026`

`ece@koleksiyonum.test` ve `mert@koleksiyonum.test` de aynı şifreyle açılır (demo'nun arkadaşları).

## Neler var

- **Docker gerekmez.** Veritabanı PGlite ile Node'un içinde çalışır ve OneDrive dışında,
  `%LOCALAPPDATA%\koleksiyonum\dev-db` klasöründe kalır. Canlı veya test sitesinin verisine bağlanmaz.
  Bozulursa (ör. bilgisayar `npm run dev` açıkken kapandıysa) bir sonraki açılışta örnek verilerle kendiliğinden yeniden kurulur.
- **Backend canlıdakiyle aynı kod**, aynı migration'lar. Yeni bir migration eklenince `npm run dev` onu kendisi uygular.
- **Örnek veriler:** ilk açılışta 3 kullanıcı, dört türden 14 içerik (bekleyen/devam eden/biten,
  puanlı/puansız, ilerlemeli, uzun başlıklı), arkadaşlıklar, yorumlar ve bildirimler yüklenir.
- **Anında güncelleme:** CSS ve JSX dosyalarını kaydedince sayfa yenilenmeden değişir.
- **Film/dizi/müzik araması** `.env.local` içindeki `TMDB_READ_ACCESS_TOKEN` ve `YOUTUBE_API_KEY` ile çalışır.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Uygulamayı başlatır (veriler korunur) |
| `npm run dev:reset` | Yerel veritabanını silip örnek verilerle baştan kurar |
| Ctrl+C | Durdurur |
| `npm run build` | Canlıya giden uygulamayı derler (CI ile aynı) |
