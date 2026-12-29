# Beğeniler ve yorumların bağımsız backende taşınması

Bu aşama yalnız `test.koleksiyonum.com.tr/collection-app` üzerindeki deneme uygulamasına aittir. Canlı Supabase kayıtları henüz aktarılmadı. `backend/migrations/011_discussions.sql` dosyasını Supabase'te çalıştırma; staging CI bunu kendi PostgreSQL veritabanımıza uygular.

## Kullanım ve kurallar

- İçerik kartında beğeni/beğenmeme sayıları ve varsa yorum sayısı görünür. Aynı tepkiye tekrar basmak oyu kaldırır; diğerine basmak değiştirir. Kendi içeriğine oy veremezsin.
- Açık profilin ziyaretçisi tepki toplamlarını görebilir. Tepki vermek, yorumları okumak, yorum/yanıt yazmak ve yorumlara tepki bırakmak için içerik sahibiyle arkadaşlık gerekir. İçerik sahibi kendi yorum bölümünü kullanabilir.
- Yorumlar profil adıyla veya anonim paylaşılır. Anonim yorumda yazarın kimliği, kullanıcı adı ve profil kimliği API yanıtına eklenmez. Oy verenlerin kimliği de API'den dönmez. Veritabanında kimliklerin tutulması, kişinin kendi yorumunu silmesini ve tek oy kuralını mümkün kılar.
- Yanıtlar ana yorumun altında sıralanır. Bir yanıtın altına yeni bir alt seviye oluşturulmaz.
- İçerik sahibi ve yorum yazarı yorumu silebilir. Arkadaşlık sona erse bile yazar **Profilim → Yorumlarım** bölümünden kendi yorumunu silebilir.
- Silinen yorum ekrandan ve sayaçtan çıkar; gövdesi veritabanında temizlenir. Yanıtları korunur. Yanıt ilişkisini korumak için boş bir teknik kayıt kalır; kullanıcıya “silinen yorum” satırı gösterilmez.
- Yazan kişi yorumunu **Spoiler içeriyor** diye işaretleyebilir. Bu yorum başkalarına kapalı gelir, **Göster** deyince açılır; yazan kendi yorumunu açık görür. İşaret her yorumdan sonra sıfırlanır.
- Yorum ekleyince daha önce yüklenmiş yorumlar korunur. Sonradan gelen sayfalardaki aynı kayıtlar tekrar gösterilmez.
- Kullanıcıya kelime/karakter sayacı veya metin uzunluğu şartı eklenmedi. Sunucu istek boyutunu 256 KiB ile sınırlar; bu bir taşıma/kaynak koruma sınırıdır. Boş yorum kabul edilmez. Yazma işlemleri hesap başına 15 dakikada 100 istekle sınırlıdır.

## Hangi dosya ne yapıyor?

| Dosya | Görevi |
| --- | --- |
| `backend/migrations/011_discussions.sql` | Tepki/yorum tabloları, erişim, anonim çıktı, silme ve sıralama kuralları. |
| `backend/src/discussions.js` | Oturum, kaynak kontrolü, istek doğrulama, hız sınırı ve SQL çağrıları. |
| `src/independent/useEngagement.js` | Görünen içeriklerin sayılarını tek tek yerine en fazla 100'lük gruplarla getirir. |
| `src/independent/ItemEngagement.jsx` | Kart üzerindeki tepki düğmeleri ve yorum sayısı. |
| `src/independent/CommentsPanel.jsx` | Yorum, yanıt, anonim seçim, tepki ve silme onayı. |
| `src/independent/MyComments.jsx` | Kullanıcının kendi yorumlarını listeler ve siler. |
| `src/independent/discussionClient.js` | İstekler ve yüklenmiş yorumları kaybetmeden birleştirme. |

Örnek akış: “Gönder” → tarayıcı içerik kimliğini ve yorum metnini gönderir → backend gönderen kişiyi oturumdan bulur → PostgreSQL arkadaşlığı kontrol eder → yorumu kaydeder → kimliği gerektiğinde gizlenmiş bir sonuç döndürür → arayüz yeni yorumu mevcut listeye ekler.

Tarayıcı `author_id` veya `voter_id` seçemez. Veritabanı uygulama rolü tablolara doğrudan erişemez. Yazma sırasında içerik ve arkadaşlık kilitleri tutulur; aynı anda arkadaşlık kaldırıldığında eski erişimle işlem sürdürülmesi önlenir. Tek kullanıcı/tek kayıt oyları birincil anahtarla korunur.

Yorum sayfaları en fazla 50 kayıt getirir. Sayfa işaretçisi ana yorum ve yorum kimliğinden oluşur; çok yanıtlı bir yorum bir sonraki sayfada devam edebilir. Böylece büyük bir konuşma tek isteği sınırsız büyütmez.

## Doğrulama

`tests/independentDiscussions.test.js`: dört geçici hesapla arkadaş olmayanın engellenmesi, anonim bilgi sızıntısı, oy değiştirme/kaldırma, kendi oyunu engelleme, yanlış içeriğe yanıt, silme yetkileri, arkadaşlıktan sonra silme ve sayfalama.

`tests/independentDiscussionClient.test.js`: yeni yorum ve yanıt eklendiğinde eski yorumların korunması, doğru sıralama ve yinelenen kayıtların ayıklanması.

Deneme için arkadaş iki ayrı hesap kullan. Birinin içeriğine diğerinden tepki ve anonim yorum bırak; sahibi yalnız sayıları ve “Anonim” adını görmeli. Yanıt ekle, ana yorumu sil ve yanıtların kaldığını kontrol et. Arkadaşlığı kaldırıp eski yazarın Yorumlarım'dan kendi yorumunu silebildiğini dene.

Bildirim üretimi bu migration'a dahil değildir. Bildirimlerin kendi backendimize taşınması bir sonraki aşamadır. Canlı sitedeki bildirimler mevcut Supabase sistemiyle çalışmaya devam eder.
