# Bağımsız backend: çalma listeleri

Bu aşama yalnız deneme sunucusundadır. Canlı Supabase verileri veya mevcut kullanıcı listeleri henüz taşınmadı. `014_playlists.sql` GitHub Actions yayını sırasında VPS PostgreSQL veritabanına uygulanır; Supabase SQL Editor'da çalıştırılmaz.

## Kullanım

Müzik sekmesi önce liste kartlarını gösterir. İlk kart **Eklediğim şarkılar**; devamında oluşturulan çalma listeleri bulunur. Bir karta basınca şarkılar açılır. Yeni şarkı ve yeni liste düğmeleri ana müzik görünümünde yan yanadır.

- Şarkının üç noktasından **Çalma listesine ekle** seçilir. Zaten listedeyse ikinci bir kopya oluşmaz.
- Liste içindeki **Listeyi düzenle** penceresinde ad, açıklama, kapak, şarkı seçimi ve onaylı liste silme birlikte bulunur.
- **Listeden çıkar** yalnız liste bağlantısını siler. Listeyi silmek de şarkıları koleksiyondan silmez. Şarkının kendi **Sil** işlemi ise koleksiyon kaydını ve bağlı liste üyeliklerini kaldırır.
- **Listeyi dinle** listeye eklenme sırasını izler. Önceki/sonraki düğmeleri vardır; YouTube bitiş olayı sonraki şarkıyı açar. Son şarkıda durur. Videosu olmayan şarkıda video seçimi gerekir. Oynatılamayan videoda kullanıcı başka video seçebilir veya sonraki şarkıya geçebilir. Tarayıcı otomatik oynatmayı engellerse oynat tuşuna dokunulur.

## Dosyalar ve veri modeli

`backend/migrations/014_playlists.sql` iki tablo ekler:

- `collection.playlists`: sahip, ad, açıklama, kapak ve revision (değişiklik sürümü).
- `collection.playlist_items`: liste ve şarkı arasındaki bağlantı ve eklenme sırası. Bir şarkı farklı listelerde bulunabilir ama aynı listede yalnız bir kez bulunur.

Tablolara uygulama rolü doğrudan erişemez. Güvenlik tanımlı fonksiyonlar oturumu, sahipliği ve gizliliği kontrol eder. Gizli hesapların listeleri ve kapakları yalnız kendisine ve kabul edilmiş arkadaşlarına açıktır; açık hesaplar yalnız giriş yapmış kullanıcılara görünür. Bekleyen istek yeterli değildir. Arkadaşlık kalktığında yeni istekler reddedilir. Yalnız kişinin kendi müzik kayıtları listesine eklenebilir. Eşzamanlı değişikliklerde revision uyuşmazlığı 409 döndürür.

`backend/src/playlists.js` bu fonksiyonları HTTP üzerinden çağırır. Yazma işlemlerinde kaynak/CSRF kontrolü, oturum, alan doğrulaması ve hesap başına hız sınırı uygulanır. Kapaklar en fazla 5 MB JPEG/PNG/WebP kabul edilir; mevcut fotoğraf normalleştiricisi bunları metadata içermeyen 512×512 WebP'ye dönüştürür. Dosya adı veya dış URL saklanmaz. Veritabanı yedeği liste kapaklarını da içerir.

`src/independent/MusicLibrary.jsx` kartları, liste editörünü, şarkı ekleme penceresini ve ziyaretçi görünümünü yönetir. `MusicPlayer.jsx` oynatma sırasını tutar; her şarkı açılırken backend erişimi yeniden denetler. `YouTubeFrame.jsx` görünür iframe oynatıcısını ve YouTube bitiş olayını yönetir. Pencere kapanınca oynatıcı kaldırılır. API anahtarı tarayıcıya gönderilmez.

YouTube IFrame API betiği için sayfanın CSP kuralına `www.youtube.com` ve `s.ytimg.com` eklendi. Iframe `youtube-nocookie.com` kullanır. Teknik kaynak: https://developers.google.com/youtube/iframe_api_reference

## Doğrulama

`tests/independentPlaylists.test.js` geçici PostgreSQL uyumlu PGlite üzerinde gerçek API istekleriyle sahipliği, CSRF'yi, açık/gizli profil erişimini, arkadaşlığın kaldırılmasını, kapak dönüşümünü, yinelenen üyelikleri, sürüm çakışmasını ve liste silmenin şarkıları korumasını denetler.

Yerel mobil tarayıcı kontrolü (390×844): liste oluşturma, iki şarkı ekleme, listeyi açma, simüle edilmiş YouTube bitiş olayıyla sonraki şarkıya geçme ve listeyi silince iki şarkının ana koleksiyonda kalması doğrulandı. Sayfa JavaScript hatası ve yatay taşma görülmedi. Bu test gerçek YouTube yayınının her cihazda oynatılacağını garanti etmez.
