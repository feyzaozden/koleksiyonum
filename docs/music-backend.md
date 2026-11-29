# Müzik arama, ekleme ve dinleme

Bu aşama bağımsız deneme uygulamasında çalışır. Eski Supabase şarkıları ve çalma listeleri henüz aktarılmadı. `013_music.sql` deneme PostgreSQL veritabanına CI üzerinden uygulanır; Supabase'te çalıştırılmaz.

## Akış

1. Müzik → Yeni ekle penceresinde YouTube veya MusicBrainz kataloğunu seç.
2. Şarkı/sanatçı ara. Sonuçlarda kapak, başlık, kanal/sanatçı ve mevcutsa albüm görünür. YouTube kanal adı sanatçı adı olarak varsayılmaz; albüm/yayın yılı uydurulmaz.
3. Bir sonuç seç, istersen not/puan ekle, kaydet. Elle ekleme seçeneği de korunur.
4. Dinle düğmesi görünür YouTube oynatıcısını açar. MusicBrainz veya elle eklenen kayıtlarda ilk kullanımda video seçilir. Başka video seç ile değiştirilebilir.
5. Video seçimi yalnız sahibinin kaydına yazılır. Ziyaretçi dinlemek için geçici video seçebilir; başkasının kaydını değiştiremez. Gizli hesabın şarkısına erişim arkadaşlık gerektirir.

## Dosyalar

- `backend/src/music-catalog.js`: YouTube ve MusicBrainz istekleri. Sunucuda 5 dakikalık, en fazla 100 girişlik önbellek bulunur. MusicBrainz istekleri sıraya alınır, en az 1,1 saniye arayla gönderilir; kuyruk sınırlıdır.
- `backend/src/music.js`: oturum, kaynak, gövde ve kişisel alan doğrulaması. Kaydetmeden önce şarkı bilgilerini tekrar sağlayıcıdan alır. Video seçerken genel erişime açık ve gömülebilir video aranır. Şarkının sahibi olmayanın güncellemesi sağlayıcı isteğinden önce engellenir.
- `backend/migrations/013_music.sql`: oturum sahibine şarkı kaydetme, güncelleme ve gizlilik kontrollü oynatma bilgisi. Günlük 100 ekleme sınırı ve mevcut mükerrer kayıt kontrolleri korunur. Aynı MusicBrainz kaydı veya kaynak YouTube videosu aynı kişiye ikinci kez eklenemez. Video değiştirmek ilk kaynak kimliğini değiştirmez.
- `src/independent/MusicSearch.jsx`: kaynak seçimi, arama, sonuçlar ve kapaklar.
- `src/independent/MusicPlayer.jsx`: site içi oynatıcı ve video değiştirme. Kapatınca iframe kaldırılır ve oynatma durur.
- `deploy/staging/configure-music.sh`: YouTube anahtarını gizli girdiden alır, mevcut ortamı yedekler, backend'i günceller; sağlık kontrolü başarısızsa eski ortamı geri yükler.

Tarayıcıya YouTube API anahtarı gönderilmez. Anahtar VPS'teki korumalı `.env.staging.local` dosyasında saklanır; Compose yalnız backend'e aktarır. `VITE_` öneki kullanılmaz. Anahtar değiştirilirse Google Cloud'da YouTube Data API v3 izni ve varsa sunucu IP kısıtı kontrol edilir.

Uygulama arayüzünü kendimiz sunuyoruz; müzik verisi ve video yayını dış sağlayıcılardan gelir. Ses dosyası sunucuya indirilmez. YouTube gömme izni, bölge/yaş kısıtı veya tarayıcı ayarı nedeniyle bazı videolar oynatılamayabilir; başka sürüm seçilebilir. Oynatıcı kullanıcı etkileşimiyle başlar.

Oynatıcıda yalnız YouTube gizlilik geliştirilmiş iframe alanına izin verilir. Sayfa CSP'si kapak sunucularına da izin verir. Iframe, YouTube'un istemci tanımlaması için site kökenini referrer olarak gönderir; uygulamanın diğer isteklerindeki genel referrer kuralı değişmez. Referans: https://developers.google.com/youtube/iframe_api_reference

## Kontroller

`tests/independentMusic.test.js`: kaynak kimlikleri, albüm eşleşmesi, gömülemeyen video, oturum/CSRF, başkasının şarkısını değiştirme, gizli/açık oynatma erişimi, eski sürümle güncelleme, mükerrer kayıtta kota geri alma ve günlük sınır.

Bu adım tek şarkı arama/ekleme/dinleme içindir. Çalma listeleri, liste kapakları ve sıra ile otomatik çalma bir sonraki aşamadır.
