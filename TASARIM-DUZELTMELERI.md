# koleksiyonum — tasarım düzeltmeleri

Bu liste 7 ekran görüntüsüne bakılarak çıkarıldı: Ana Sayfa, Arkadaşlar paneli, Koleksiyonum (Dizi), Keşfet, IMDb, Profilim, Bildirimlerim. Giriş ekranı, "Yeni ekle" penceresi, yorumlar, "..." menüleri ve dar ekranlar görülmedi.

## Nasıl kullanılır

- Bu dosyayı projenin köküne koy (`AGENTS.md` ile aynı yere).
- Her seferinde yalnızca bir madde: `git commit` at, maddeyi uygulat, tarayıcıda bak, beğendiysen tekrar commit at.
- Sırayı koru: 0–6 temel parçalar, 7–16 sayfalar, 17–19 son rötuşlar.
- Codex'e şunu yazabilirsin: "TASARIM-DUZELTMELERI.md içindeki 7. maddeyi uygula, başka maddeye dokunma." Ya da maddenin prompt'unu kopyala.

---

## 0. Kurulum

**Gördüğüm:** Renkler ve boyutlar büyük ihtimalle CSS içinde tek tek yazılı; ortak bir değişken dosyası yok.

**Sen yap:**
1. `src` içinde `styles` klasörü oluştur, `tokens.css` dosyasını içine koy.
2. `AGENTS.md` dosyasını proje köküne koy (`package.json` ile aynı klasör).
3. Terminalde: `npm install lucide-react @fontsource-variable/fraunces @fontsource-variable/plus-jakarta-sans` (lucide-react zaten kuruluysa tekrar kurulmaz).

**Prompt:**
```
AGENTS.md ve src/styles/tokens.css projeye eklendi.
1. tokens.css'i uygulamanın giriş dosyasından import et; @fontsource-variable/fraunces ve @fontsource-variable/plus-jakarta-sans paketlerini de aynı yerden import et.
2. Mevcut CSS'teki sabit renk, font, boşluk, köşe yuvarlaklığı ve gölge değerlerini tokens.css'teki en yakın değişkenlere bağla. Yazı tipi dışında görünüm neredeyse aynı kalmalı; yerleşimi ve içeriği değiştirme.
3. Eşleşmeyen değerleri bana listele, yeni değişken ekleme.
```

---

## 1. Sayfa başlıkları

**Gördüğüm:** "Hoş geldin, Feyza Özden!" Keşfet, IMDb, Koleksiyonum, Profilim ve Bildirimlerim'de de görünüyor. Bildirimlerim'de altında ikinci bir "Bildirimlerim" başlığı daha var.

**Prompt:**
```
Üst başlık alanını sayfaya göre değiştir: "Hoş geldin, <ad>!" yalnızca Ana Sayfa'da görünsün. Diğer sayfalarda üst başlık sayfanın adı olsun. Bildirimlerim sayfasındaki ikinci büyük başlığı kaldır. Başlıklar --font-display ve --text-2xl kullansın.
```

---

## 2. Arama kutuları

**Gördüğüm:** Üst çubukta "Koleksiyonunda ara..." her sayfada var. Koleksiyonum'da ayrıca "Başlık, yazar veya not ara...", IMDb'de "İçerik ara...", Keşfet'te "Kullanıcı ara..." var. Aynı sayfada iki arama kutusu ve üç farklı stil görünüyor.

**Prompt:**
```
Tek bir arama bileşeni oluştur (yükseklik --control-h, aynı köşe, aynı zemin, soldaki ikon lucide Search). Koleksiyonum, IMDb ve Keşfet sayfalarındaki sayfa içi aramaları bu bileşenle yap. Sayfa içi araması olan sayfalarda üst çubuktaki genel aramayı gizle; diğer sayfalarda göster.
```

---

## 3. Çipler, sekmeler ve durum rozetleri

**Gördüğüm:** Koleksiyonum'da büyük tür sekmeleri ve küçük durum çipleri var; "Tümü" çipi mavi çerçeveli. IMDb, Keşfet ve Bildirimler'de çipler başka boyutlarda. Seçili çip rengi sayfaya göre değişiyor. Durum ("İzleniyor", "İzlendi") bazı yerlerde düz yazı.

**Prompt:**
```
1. Tek bir Chip bileşeni oluştur: yükseklik --control-h, --radius-pill, seçili = --forest zemin + --text-on-dark yazı, seçili değil = --surface zemin + 1px --line kenar. Tüm sayfalardaki çip, sekme ve filtre butonlarını bu bileşene geçir. "Tümü" çipindeki mavi çerçeveyi kaldır.
2. Tek bir StatusBadge bileşeni oluştur: bekleyen = çerçeveli rozet, devam eden = dolgulu nokta + --mint zemin + --forest yazı, biten = CircleCheck ikonu + --forest zemin + --text-on-dark yazı. Etiketler türe göre: İzlenecek/İzleniyor/İzlendi (film, dizi), Okunacak/Okunuyor/Okundu (kitap), Dinlenecek/Dinleniyor/Dinlendi (müzik). Düz yazı olarak görünen tüm durum bilgilerini bu bileşene geçir.
```

---

## 4. Form alanları

**Gördüğüm:** Arama kutusu, "En Yeni" seçimi ve "Ben ve arkadaşlarım ▼" seçimi farklı yükseklik, zemin ve kenarlarda. Profilde biyografi kutusu diğer alanlardan dar (yaklaşık 2/3). Etiket ile alan arası ve gruplar arası boşluk sıkışık.

**Prompt:**
```
Input, textarea ve select için ortak stil tanımla: input ve select --control-h yükseklik ve --radius-pill; textarea --radius-md; hepsi 1px --line kenar ve --surface zemin. Native select görünümünü kaldır, ok için lucide ChevronDown kullan (metin olarak yazılmış ▼ simgesini kaldır). Profil formunda tüm alanlar aynı genişlikte olsun. Etiket ile alan arası --space-2, alan grupları arası --space-5 olsun.
```

---

## 5. Emoji yerine ikon

**Gördüğüm:** Koleksiyonum'da ⏳ ▶️ ✅ 📅 👍 👎, kapağı olmayan içerikte 📺 var. Kenar çubuğunda ise çizgi ikonlar kullanılıyor. İki stil karışık.

**Prompt:**
```
Arayüzdeki tüm emojileri lucide-react ikonlarıyla değiştir: bekleyen → Hourglass, devam eden → Play, biten → CircleCheck, tarih → Calendar, beğen → ThumbsUp, beğenme → ThumbsDown. Kapak görseli olmayan içerikler için türe göre ikon kullan (Book, Film, Tv, Music); zemin --type-soft, ikon --type rengi. Kullanıcıların kendi yazdığı metinlere (biyografi, yorum, not) dokunma.
```

---

## 6. Biçim ve dil tutarlılığı

**Gördüğüm:**
- Tarih üç farklı biçimde: `22.11.2026`, `19 Kas 2026`, `22.11.2026 01:03:13`.
- Puan üç farklı biçimde: `7/10`, `9/10`, `10.0/10`.
- Yıldız bazen sarı, bazen siyah.
- "Profil Fotoğrafı Değiştir" Title Case, diğer etiketler cümle düzeninde.
- Durum için iki ayrı sözlük: "İzlenecek/İzleniyor/İzlendi" ve "Bekliyor/Devam/Tamam".

**Prompt:**
```
AGENTS.md'deki "Biçim ve dil" kurallarını tüm arayüzde uygula. Ortak yardımcı fonksiyonlar yaz (formatDate, formatRating) ve tarih ile puan gösteren her yerde onları kullan. Yıldızları --star renginde yap. Title Case yazılmış etiketleri cümle düzenine çevir. "Bekliyor/Devam/Tamam" ifadelerini kaldırıp türe göre durum etiketlerini kullan. Yeni özellik ekleme.
```

---

## 7. Ana Sayfa: öne çıkan kartlar

**Gördüğüm:** Kırmızı ve petrol mavisi gradyan kartlar paletin geri kalanıyla bağlantısız. Arkadaşlar paneli açılınca başlıklar 3–4 satıra kırılıyor. "İZLENİYOR" büyük harfli etiket. Posterin arkasında koyu bir çerçeve kutusu var. "Kaldığın yerden devam et" yazıyor ama kartta devam etmeyi sağlayan bir buton ya da ilerleme bilgisi yok.

**Prompt:**
```
Ana Sayfa'daki "Kaldığın yerden devam et" kartlarını düzenle: kart rengi içeriğin türüne göre olsun (data-type, --type; aynı renkten hafif bir gradyan kullanabilirsin). Başlık --text-hero boyutunda ve en fazla 2 satır (line-clamp) olsun. Büyük harfli etiketi kaldır; yerine StatusBadge ve (varsa) "1. sezon · 2. bölüm" bilgisini göster. Posterin arkasındaki koyu çerçeveyi kaldır. Karta "Devam et" butonu ekle; butonun ne yapacağı belirsizse dur ve bana sor. Kartlar kapsayıcı genişliğine göre (container query) 2 sütundan 1 sütuna geçsin.
```

---

## 8. Ana Sayfa: koleksiyon özeti

**Gördüğüm:** Panel açıkken "Toplam içerik" iki satıra kırılıyor ve rakam diğerlerinden aşağıda kalıyor (80, diğer rakamlarla aynı hizada değil). Kartlar tek renk; türlerle bağları görünmüyor.

**Prompt:**
```
"Koleksiyon özeti" kartlarında etiket tek satırda kalsın (dar alanda sütun sayısını azalt) ve rakamlar aynı taban çizgisinde hizalansın. Kitap, Film, Dizi, Müzik kartlarına kendi türünün ikonunu ve --type-soft zeminini ver; karta tıklayınca Koleksiyonum sayfasında o tür sekmesi açılsın. "Toplam içerik" kartı nötr kalsın.
```

---

## 9. Ana Sayfa: son eklenenler

**Gördüğüm:** Başlık, yönetmen/yazar ve durum sütunları satırdan satıra farklı hizada ("Gary Ross" ile "Victor Fresco" aynı yerde değil; "İzlendi" ve "İzleniyor" farklı sağ kenarda; puan bazı satırlarda var, bazılarında yok). Kapak ya da tür görseli yok. "Tümünü gör" bağlantısı yok.

**Prompt:**
```
"Son eklenenler" satırlarını CSS grid ile sabit sütunlara böl: [küçük kapak veya tür ikonu] [başlık] [yönetmen/yazar] [puan] [durum]. Puan yoksa sütun boş kalsın ama hizalama bozulmasın. Durum için StatusBadge, puan için formatRating kullan. Bölüm başlığının sağına "Tümünü gör" bağlantısı ekle (Koleksiyonum'a gitsin).
```

---

## 10. Arkadaşlar paneli

**Gördüğüm:** Panel açılınca sayfa içeriğini sıkıştırıyor ve kartları kırıyor. Aktivite satırlarında avatar yok, tarih ham (`22.11.2026`).

**Prompt:**
```
Arkadaşlar panelini içeriği itmeyen, sağdan kayarak açılan bir panele çevir (arkasında hafif karartma; Esc ve dışarı tıklama ile kapansın; kapat butonuna aria-label ver). Genişlik en fazla 360px. Aktivite satırlarına kullanıcı avatarı ekle (fotoğraf yoksa baş harfli --mint daire), tarihleri formatDate ile yaz.
```

---

## 11. Koleksiyonum: sekmeler ve filtreler

**Gördüğüm:** Büyük tür sekmeleri çok yer kaplıyor. Sayısal özet (İzlenecek / İzleniyor / İzlendi) ile filtre çipleri (Bekliyor / Devam / Tamam) aynı bilgiyi iki kez, farklı kelimelerle veriyor. "+ Yeni ekle" kendi satırında tek başına duruyor. Arama, çipler ve sıralama farklı yükseklikte.

**Prompt:**
```
Koleksiyonum sayfasını düzenle:
1. Kitap/Film/Dizi/Müzik sekmelerini küçült: tür ikonu + ad + adet; seçili sekme --type rengiyle dolsun.
2. Üstteki sayısal özeti ve durum çiplerini tek satırda birleştir: Tümü + türe göre üç durum, her çipte adet göstererek. Etiketler StatusBadge'deki sözcüklerle aynı olsun.
3. "+ Yeni ekle" butonunu arama ve sıralamanın bulunduğu satıra, sağa taşı.
4. Arama, sıralama ve butonlar aynı yükseklikte (--control-h) olsun.
```

---

## 12. Koleksiyonum: içerik kartı

**Gördüğüm:** Kart çok uzun ve çok sayıda küçük öğe içeriyor (tarih, sezon/bölüm, "Bölümü bitirdim", 👍 0, 👎 0, Yorumlar (2)). Durum sağ altta düz yazı. "Yorumlar (2)" yazısı diğer butonlardan büyük. Takvim emojili tarihin ne olduğu belli değil. Kapağı olmayan kartta mavi kare ve TV emojisi var; kapaklı kartın boyutu ve stiliyle uyuşmuyor. Puan satırında sarı yıldız var (başka sayfalarda siyah).

**Prompt:**
```
Koleksiyonum'daki içerik kartını yeniden düzenle:
- Sol: kapak (80×120, --radius-sm). Kapak yoksa aynı boyutta, türe göre ikonlu --type-soft zemin.
- Orta: başlık (--text-lg, kalın); altında "Victor Fresco · 2017" (--text-muted); altında ilerleme ("1. sezon · 2. bölüm") ve puan (formatRating, --star).
- Sağ üst: StatusBadge ve "..." menüsü.
- Alt satır: "Bölümü bitirdim" (ikincil buton) ile beğen / beğenme / yorum butonları; hepsi aynı boyut ve yazı boyutunda, lucide ikon + sayı.
- Tarihi "Eklendi: 19 Kas 2026" diye etiketle ya da kaldır.
- Kart yüksekliği içerikle belirlensin; gereksiz boşluk kalmasın.
```

---

## 13. Keşfet

**Gördüğüm:** Sayfada "Keşfet" başlığı yok (Hoş geldin yazıyor). Sekmeler (Arkadaşlar / İstekler) başka sayfalardaki çiplerden farklı. "Arkadaşsınız" butonları pasif gri, düşük kontrastlı; buton gibi duruyor ama tıklanmıyor. Sayfa adı Keşfet ama içerik yalnızca kullanıcı ve arkadaş listesi.

**Karar senin:** Ya sayfanın adını "Arkadaşlar" yap ya da gerçek bir keşfet içeriği ekle (arkadaşların son eklediği içerikler gibi).

**Prompt:**
```
Keşfet sayfasında: (1) sekmeler için Chip bileşenini kullan. (2) "Arkadaşsınız" pasif butonunu rozete çevir: lucide Check ikonu + "Arkadaş", --mint zemin, --forest yazı. Arkadaşlıktan çıkarma gibi işlemler "..." menüsünde kalsın. (3) Kullanıcı satırlarında avatar, ad ve @kullanıcıadı hizası tüm satırlarda aynı olsun.
```

---

## 14. IMDb sayfası

**Gördüğüm:** Menüde ve sayfada "IMDb" adı kullanılıyor. IMDb başka bir şirketin markası; sayfa ise senin ve arkadaşlarının puanlarını gösteriyor, bu yüzden kullanıcılar verinin IMDb'den geldiğini sanabilir. Farklı bir ad bu karışıklığı önler (hukuki değerlendirme değil, kullanıcı deneyimi notu). Ayrıca puan pilindeki yıldız siyah ve "10.0/10" biçiminde; listede kapak yok; alıntı bloğunda tek başına sarı bir sol çizgi var; ilk üç sıra diğerlerinden ayrışmıyor.

**Karar senin:** Aşağıdaki prompt adı "Sıralama" yapıyor; başka bir ad seçebilirsin.

**Prompt:**
```
IMDb sayfasını düzenle: (1) Menüdeki ve sayfadaki "IMDb" adını "Sıralama" yap ve ikonunu lucide Trophy yap. (2) Puanı formatRating ile yaz, yıldız --star renginde olsun. (3) Her satıra küçük kapak veya tür ikonu ekle. (4) Alıntı bloğunun sol çizgisi içeriğin --type rengi olsun. (5) 1., 2. ve 3. sıra numaraları --forest zeminli ve --text-on-dark yazılı, diğerleri --mint zeminli olsun.
```

---

## 15. Profilim

**Gördüğüm:** Kart sayfanın yaklaşık 2/3'ünü kaplıyor, sağ taraf boş görünüyor. Alanlar farklı genişlikte. Sayfa başlığı yok. Formun altındaki bölümü görmedim.

**Prompt:**
```
Profilim sayfasında formu en fazla 640px genişlikte ve içerik alanında ortalanmış göster; tüm alanlar aynı genişlikte olsun. Profil fotoğrafı ile "Profil fotoğrafını değiştir" butonunu yan yana koy (fotoğraf solda). Kaydet ve Vazgeç butonları formun sağ altında dursun. Formun altındaki bölümlere dokunma.
```

---

## 16. Bildirimlerim

**Gördüğüm:** Satırlar birbirine yapışık (aralarında yaklaşık 2px; diğer sayfalarda 12px). Her satır aynı görünüyor: ikon ya da avatar yok, yorum / beğeni / beğenmeme ayırt edilmiyor. Her satırın sağında "Okundu" yazıyor, bu yüzden okunmamış olanı ayırt edemiyorsun. Zaman ham: `22.11.2026 01:03:13`. "Yenile" butonu sekmelerin altında tek başına duruyor. Zil ikonunda ve kenar çubuğunda okunmamış göstergesi yok.

**Prompt:**
```
Bildirimler sayfasını düzenle:
1. Satırlar arası boşluk --space-3 olsun.
2. Her satırın soluna tür ikonu koy: yorum → MessageCircle, beğeni → ThumbsUp, beğenmeme → ThumbsDown (--mint zeminli daire içinde).
3. İçerik adı kalın yazılsın.
4. "Okundu" yazısını kaldır: okunmamış bildirimde --forest renkli nokta ve kalın metin olsun, okunmuşta nokta olmasın; okunmamış bildirime tıklayınca okundu olsun.
5. Zamanı formatDate ile yaz; tam tarih title içinde dursun.
6. "Yenile" butonunu sekmelerle aynı satırın sağına taşı, RefreshCw ikonu ekle.
7. Üst çubuktaki zil ikonuna ve kenar çubuğundaki "Bildirimlerim" öğesine, okunmamış bildirim varsa küçük bir nokta ekle.
```

**İsteğe bağlı:** "Bir kişi ... beğenmedi" bildirimleri tekrar ediyor. Aynı içeriğe gelen bildirimleri gruplamak istersen ("Santa Clarita Diet: 2 yorum, 1 beğeni") ayrı bir görev olarak iste.

---

## 17. Erişilebilirlik ve kontrast

**Gördüğüm:** "Arkadaşsınız" gibi gri yazılar açık zeminde düşük kontrastlı. Yazar ve tarih gibi ikincil metinler açık gri. İkon butonlarda (zil, "...", kapat) metin etiketi yok.

**Prompt:**
```
Metin kontrastını denetle: --text-muted ve rozet/çip metinleri --surface ve --paper üzerinde en az 4.5:1 olmalı. Sağlamayanları, tokens.css'teki mevcut değişkenin değerini koyulaştırarak düzelt; yeni değişken ekleme. İkon butonlara aria-label ekle. Tüm etkileşimli öğelerde klavye odağı görünür olsun.
```

---

## 18. Dar ekranlar

**Gördüğüm:** Yalnızca geniş masaüstü görünümünü gördüm. 390px genişlikte kenar çubuğunun ve kartların nasıl davrandığını bilmiyorum.

**Prompt:**
```
Arayüzü 390px genişlikte kontrol et. Önce neyi değiştireceğini listele ve onayımı bekle. Önerim: 900px altında kenar çubuğu alt sekme çubuğuna ya da açılır menüye dönüşsün, kartlar tek sütun olsun, yatay kaydırma çıkmasın.
```

---

## 19. Hareket (canlı his)

**Prompt:**
```
Etkileşimli öğelere hover ve basma geri bildirimi ekle: kartlarda hover'da 2px yukarı kalkma + --shadow-lift, butonlarda basınca scale(0.98); süre --dur, eğri --ease. Panel ve menü açılışları 180ms'lik kayma/solma ile olsun. Sayfa yüklenirken toplu animasyon ekleme.
```