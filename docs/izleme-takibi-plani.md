# Netflix ve HBO Max izleme takibi: plan

Durum: **plan, henüz kod yazılmadı.** Tarih: 28 Aralık 2026.

**Amaç:** İzlenen film ve dizilerin elle yazılmadan koleksiyona eklenmesi, dizilerde kalınan bölümün güncellenmesi.

## Kısa karar

1. **Önce Netflix dosyası içe aktarılsın.** Netflix'in resmî olarak verdiği geçmiş dosyası siteye yüklenir. Telefonda ve televizyonda izlenenleri de kapsar, eklenti gerektirmez.
2. **Eklenti ikinci adım olsun, önce yalnızca kendi kullanımımız için denensin.** Teknik olarak yapılabilir ama Netflix'in kullanım koşullarıyla çelişiyor ve sık bozulur.
3. **Hiçbir şey onaysız eklenmesin.** Bulunanlar "Onay bekleyenler" listesine düşer, kullanıcı seçip ekler.

## Neden doğrudan bağlanamıyoruz?

Netflix ve HBO Max'in başka sitelerin izleme geçmişini okuyabileceği, herkese açık resmî bir bağlantısı bulunamadı. Kalan yollar:

| Yol | Netflix | HBO Max | Telefon ve TV | Risk |
|---|---|---|---|---|
| Geçmiş dosyasını yüklemek | Var: "Download All" (CSV) | Hazır dosya bulunamadı | Kapsar | Düşük |
| Tarayıcı eklentisi, izlerken | Yapılabilir | Yapılabilir | Kapsamaz, yalnızca bilgisayar tarayıcısı | Yüksek |
| Tarayıcı eklentisi, geçmiş sayfasını okuyarak | Yapılabilir | Yapılabilir | Kapsar | Yüksek |
| Kullanıcının Netflix/HBO şifresini almak | **Yapılmayacak** | **Yapılmayacak** | – | Kabul edilemez |

HBO Max'te kişisel veri erişim talebi formu var, ancak gelen verinin biçimi ve süresi belli değil. Düzenli takip için uygun değil.

Eklentinin mümkün olduğunun örneği: açık kaynaklı (MIT) [Universal Trakt Scrobbler](https://github.com/trakt-tools/universal-trakt-scrobbler). Belgesinde Netflix ve HBO Max için hem izlerken kaydetme hem geçmişten alma destekleniyor görünüyor. Çalışmadığını yazan kullanıcılar da olduğu için güvenmeden önce denenmeli.

## Riskler

- **Kullanım koşulları:** [Netflix koşulları](https://help.netflix.com/legal/termsofuse) hizmete otomatik araçlarla erişmeyi, hizmete kod eklemeyi ve veri toplamayı yasaklıyor. Eklenti bunlara takılabilir; en kötü durumda kullanıcının Netflix hesabı etkilenebilir. Dosyayı Netflix'in kendi düğmesiyle indirmek bu sorunu doğurmaz. HBO Max'in Türkiye koşulları henüz okunmadı.
- **Bakım:** Netflix veya HBO sayfasını değiştirdiğinde eklenti bozulur ve düzeltilmesi gerekir.
- **Kişisel veri:** İzleme geçmişi hassas olabilir. KVKK metni güncellenmeli, açık bilgilendirme yapılmalı.
- **Ortak profil:** Aynı profili birkaç kişi kullanıyorsa başkasının izledikleri de gelir. Onay adımı bu yüzden şart.
- **Yanlış eşleşme:** Dosyada içeriğin yalnızca adı ve tarihi var. Aynı adlı iki film karışabilir.

## Aşama 1: Netflix dosyasını içe aktarma

### Kullanıcı ne yapar?

1. Tarayıcıdan Netflix'e girer: Hesap → Profiller → kendi profili → İzleme geçmişi → sayfanın altındaki "Download All" ([Netflix'in anlatımı](https://help.netflix.com/en/node/101917)).
2. Koleksiyonum'da **Netflix geçmişini yükle** düğmesiyle dosyayı seçer.
3. Listeyi görür: "Dark, dizi, son izlenen 1. sezon 6. bölüm, 14 Kas 2026".
4. İstediklerini işaretler, **Seçilenleri ekle** der. İstemediklerini **Yok say** ile kaldırır; bunlar sonraki yüklemede yeniden çıkmaz.

Dosya otomatik gelmez, ara sıra yeniden yüklenir. Daha önce işlenen satırlar atlanır.

### Arka planda ne olur?

1. Dosya **tarayıcıda** okunur; dosyanın kendisi sunucuya gönderilmez, yalnızca gerekli satırlar gider.
2. Dizi bölümleri tek dizi altında toplanır. Başlıklar TMDB'de aranır.
3. Tek ve kesin sonuç varsa eşleşir. Emin olunamıyorsa kullanıcıya "Hangisi?" diye sorulur, tahmin edilmez.
4. Onaylananlar bugünkü ekleme kurallarıyla koleksiyona yazılır.

### Durum kuralları

| Gelen kayıt | Koleksiyonda | Yapılacak |
|---|---|---|
| Film | Yok | "İzlendi" ve izlenme tarihiyle öner |
| Film | "İzlenecek" | "İzlendi" yapmayı öner |
| Film | "İzlendi" | Dokunma |
| Dizi bölümü | Yok | "İzleniyor" ve bölüm bilgisiyle öner |
| Dizi bölümü | "İzleniyor", daha geride | Bölümü ilerletmeyi öner |
| Dizi bölümü | Aynı yerde veya daha ileride | Dokunma |
| Dizinin yayımlanmış son bölümü | "İzleniyor" | "Bitirdin mi?" diye sor |

- **Puan, not ve kullanıcının girdiği tarihler hiçbir zaman değiştirilmez.**
- Geçmişte bir filmin görünmesi, sonuna kadar izlendiğini kanıtlamaz. Bu yüzden "İzlendi" yalnızca öneridir.

### Teknik iş listesi

- [ ] Gerçek bir dosyayla biçimi doğrula: sütunlar, Türkçe başlıklar, tarih düzeni (gün/ay karışması), bölüm adları. Örnek dosya **depoya konmaz**, depo herkese açık.
- [ ] `src/utils/netflixHistory.js`: dosyayı okuma ve bölümleri gruplama.
- [ ] Yeni migration: `collection.watch_events` (kullanıcı, kaynak, başlık, izlenme günü, sezon, bölüm, TMDB numarası, durum: bekliyor/eklendi/yok sayıldı, tekrar anahtarı). Yazma yalnızca SECURITY DEFINER işlevleriyle.
- [ ] `backend/src/watch-import.js`: `/api/collection/watch/` altında önizleme, listeleme, onaylama, yok sayma.
- [ ] `backend/src/catalog.js`: bölüm adından bölüm numarasını bulmak için TMDB sezon sorgusu. Bugün yalnızca arama ve ana kayıt var.
- [ ] Arayüz: yükleme ve "Onay bekleyenler" listesi. Yeri tasarım taslağında seçilecek; öneri Koleksiyonum sayfası.
- [ ] İngilizce metinler, testler, 1280 / 1024 / 390 px kontrolü.

### Mevcut sınırlarla çakışan noktalar

- **Günde 100 ekleme sınırı:** Yıllık geçmiş bunu aşar. Öneri: ilk sürümde sınır kalsın, fazlası listede ertesi günü beklesin.
- **TMDB aramaları:** Kullanıcı başına dakikada 60 sınırı var. Eşleştirme parça parça yapılmalı, ilerleme gösterilmeli.
- **İstek boyutu:** Bugünkü sınır 16 KB. Satırlar küçük gruplar halinde gönderilmeli.
- **Aylık mektup:** Bitiş tarihi eskiyse içerik o eski ayda bitmiş sayılır, bu ayın mektubunu şişirmez. "Eklendi" tarihi ise bugün olur; toplu yüklemenin "eklenenler" sayısına girip girmeyeceğine karar verilmeli.
- **Yıllık özet:** Bir kez hazırlanır, sonradan yüklenen geçmişle değişmez.
- **Arkadaş bildirimleri ve akış:** Toplu yükleme arkadaşların ekranını doldurmamalı.

## Aşama 2: Tarayıcı eklentisi (deneme)

Yalnızca Aşama 1 oturduktan sonra ve önce mağazaya koymadan, kendi tarayıcımızda.

### Nasıl çalışır?

1. Koleksiyonum'da **Eklentiyi bağla** denir, tek kullanımlık bir kod çıkar, eklentiye yazılır.
2. Netflix veya HBO Max'te video oynarken eklenti başlığı, sezonu, bölümü ve izlenen oranı okur.
3. Oran yaklaşık %85'i geçince tek bir kayıt gönderir.
4. Kayıt **aynı "Onay bekleyenler" listesine** düşer. Kullanıcı isterse sonradan "bölümleri kendiliğinden ilerlet" ayarını açar; yeni içerik ekleme yine onay ister.

### Güvenlik kuralları

- Eklenti sitenin oturum çerezini kullanmaz ve Koleksiyonum şifresini istemez.
- Kendine ait bir anahtarı olur: yalnızca izleme kaydı ekleyebilir, koleksiyonu okuyamaz veya silemez. Sunucuda yalnızca özeti (hash) tutulur.
- Profilim'den tek dokunuşla iptal edilir. Şifre değişince ve hesap silinince de geçersiz olur.
- Bugünkü adresler yalnızca sitenin kendisinden gelen istekleri kabul ediyor. Bu kural **gevşetilmez**; eklentiye tek ve ayrı bir adres açılır.
- İzinler yalnızca Netflix, HBO Max ve Koleksiyonum adresleriyle sınırlı kalır. Video, altyazı ve diğer sekmeler okunmaz.

### Teknik iş listesi

- [ ] Netflix ve HBO Max Türkiye kullanım koşullarını oku; devam edip etmemeye **bundan sonra** karar ver.
- [ ] Ayrı `extension/` klasörü, Manifest V3. Her platform ayrı dosyada (`netflix.js`, `hbomax.js`), biri bozulunca diğeri çalışsın.
- [ ] Migration: eklenti anahtarları (özet, oluşturma, son kullanım, iptal).
- [ ] Eşleme kodu, anahtar doğrulama, istek sınırı, iptal ekranı.
- [ ] Bağlantı yokken kayıtları bekletme ve aynı izlemeyi iki kez göndermeme.
- [ ] Platform okunamazsa sessizce yanlış kayıt göndermek yerine "Şu an okunamıyor" uyarısı.

## Aşama 3: Eklentiyi herkese açma (isteğe bağlı)

- Chrome Web Mağazası için geliştirici kaydı ve bir kez ödenen [kayıt ücreti](https://developer.chrome.com/docs/webstore/register) gerekir.
- Mağaza [gizlilik politikası, eklenti içinde açık bilgilendirme ve onay](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) ister. İzleme verisi yalnızca anlatılan özellik için kullanılabilir.
- KVKK metni eklenti çıkmadan **önce** güncellenir: hangi veri, neden, ne kadar süre, nasıl silinir.
- Kullanım koşulları sorunu çözülmeden bu aşamaya geçilmesi önerilmez.

## HBO Max için eklentisiz çözüm

Hazır dosya olmadığından en kolay yol elle kaydı hızlandırmak: ana sayfada önerilen "Yarım kalanlar" kutusuna **Sonraki bölüm** düğmesi eklenir, bölüm tek dokunuşla ilerler. Bütün platformlarda, telefonda da çalışır.

## Veri saklama

- "Yok sayılan" kayıtların başlığı silinir, yalnızca yeniden çıkmaması için tekrar anahtarı kalır.
- Onaylanmayan kayıtlar 90 gün sonra silinir (öneri).
- Kullanıcı bütün izleme kayıtlarını tek seferde silebilir. Hesap silinince hepsi gider.
- Kayıtları arkadaşlar ve admin ekranları göstermez. Koleksiyona eklenen içerik, normal gizlilik ayarına uyar.

## Ne zaman "tamam" deriz? (Aşama 1)

- Aynı dosya iki kez yüklenince yeni kayıt oluşmaz.
- Mevcut puan, not ve tarihler değişmez.
- Belirsiz başlıklar kendiliğinden eklenmez.
- Bozuk veya başka bir dosya anlaşılır bir hata verir.
- Eski tarihli kayıtlar bu ayın "bitirilenler" sayısını artırmaz.
- Bir kullanıcı başkasının kayıtlarını göremez.

## Karar bekleyenler

1. Aşama 1 ile başlansın mı? Öneri: evet.
2. Yükleme düğmesi nerede dursun: Koleksiyonum mu, Profilim mi? Öneri: Koleksiyonum.
3. İlk yüklemede bütün geçmiş mi gelsin, yalnızca bu yıl mı? Öneri: kullanıcı seçsin, "Bu yıl" seçili gelsin.
4. Eklenti denemesi yapılsın mı? Öneri: koşullar okunduktan sonra karar verilsin.
