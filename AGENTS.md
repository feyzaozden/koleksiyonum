# koleksiyonum — arayüz kuralları

Bu kurallar arayüzle ilgili her görevde geçerlidir.

## Sınır
- Yalnızca istenen sayfaya veya bileşene dokun.
- İş mantığına (fetch, API, auth) ve `tests/` klasörüne dokunma.
- Kapsam dışında bir sorun görürsen düzeltme; işin sonunda listele.

## Tasarım değişkenleri
- Renk, font, boşluk, köşe ve gölge değerleri yalnızca `src/styles/tokens.css` içindeki değişkenlerden gelir.
- Yeni renk, yeni font veya sabit `#hex` / `px` renk değeri ekleme. Eksik bir değer gerekiyorsa dur ve sor.

## Renk anlamı
- Tasarım "Pano": açık gri zemin (`--bg`), üstünde beyaz yuvarlak kutular (`--surface`), tek vurgu rengi koyu antrasit (`--accent`). Sayfaya başka renk ekleme.
- Tür renkle gösterilmez; sekme, rozet ve kartlarda tür rengi yok. `--cover-1` … `--cover-6` yalnızca kapağı olmayan içeriğin yazılı yer tutucusunda ve kaydırmalı kartın zemininde kullanılır (`coverTone(item)`).
- Durum (bekleyen / devam eden / biten) renkle değil biçimle gösterilir: bekleyen = çerçeveli rozet, devam eden = dolgulu nokta + açık zeminli rozet, biten = onay ikonu + rozet.
- Durum etiketleri türe göre değişir: İzlenecek / İzleniyor / İzlendi (film, dizi), Okunacak / Okunuyor / Okundu (kitap), Dinlenecek / Dinleniyor / Dinlendi (müzik). "Bekliyor / Devam / Tamam" kullanılmaz.
- Ana eylem butonu `--accent`. Bir ekranda en fazla bir dolu ana buton olsun.

## Bileşenler
- İkon: yalnızca `lucide-react`. Arayüzde emoji kullanma.
- Puan yıldızı `RatingStar`, hareketli ikonlar `components/AnimatedIcons.jsx` ve `styles/components/icons.css` içindedir; yalnızca kullanıcı eylemiyle oynarlar. Yıldız görseli `src/assets/rating-star.webp` (3dicons, CC0); Ana sayfadaki büyük kartta ışığı aralıklı geçer.
- Buton ve form alanı: `--control-h` yükseklik, `--radius-md`. Filtre çipi `--pill-h`, durum rozeti `--chip-h`; ikisi de `--radius-pill`. Seçili çip ve sekme = `--accent` zemin + `--text-on-dark` yazı.
- Kutu ve kart: `--surface` zemin, kenar çizgisi yok, `--radius-lg`. Gölge yok; açılan menü ve panellerde `--shadow-pop`, yan panel ve pencerede `--shadow-lift`.
- Cam görünüm (`--glass…`) yalnızca kapağı olan kaydırmalı kartın yazı kutusunda, telefondaki üst çubukta ve favori afişindeki çarpıda kullanılır; panel, menü ve diğer kutular düz kalır.
- Favori kutusunda afiş kesilmez: tamamı solda, adı yanında, zeminde aynı afişin bulanık hâli; telefonda dördü yan yana, adı altta.
- Bildirimler zilden açılan paneldir, Arkadaşlar sağdan açılan paneldir; ikisinin de ayrı sayfası yoktur.
- Kartlar ve liste satırları arasındaki boşluk her yerde `--space-3`.
- Input, textarea ve select: aynı yükseklik, aynı köşe, aynı genişlik mantığı. Native select görünümünü bırakma.
- Her sayfanın kendi başlığı vardır. "Hoş geldin, ..." yalnızca Ana Sayfa'da görünür.
- Bir ekranda tek arama kutusu bulunur; sayfa içi araması olan sayfalarda üst çubuktaki gizlenir.

## Biçim ve dil
- Metin cümle düzeninde yazılır ("Profil fotoğrafını değiştir"); Title Case kullanılmaz. Buton etiketleri fiil ile: "Kaydet", "Yeni ekle".
- Puan her yerde "7/10" biçiminde, ondalıksız; yıldız rengi `--star`.
- Tarih: son 7 gün göreli ("3 gün önce"), daha eskisi "19 Kas 2026". Saniye gösterilmez; tam tarih `title` içinde durur.
- Tarih ve puan için ortak yardımcı fonksiyonlar kullanılır (`formatDate`, `formatRating`).

## Duyarlılık
- Yan panel (Arkadaşlar) açıkken de hiçbir metin sarkmamalı veya kırık görünmemeli.
- Başlıklarda `--text-hero` / `--text-2xl` ve `line-clamp` kullan.
- 1280, 1024 ve 390 px genişlikte kontrol et.

## Hareket
- Yalnızca kullanıcı eylemine karşılık hareket: hover, basma, açılma/kapanma, `--dur` süresinde.
- Sayfa yüklenince kartlara toplu animasyon ekleme.

## Erişilebilirlik
- Klavye odağı görünür kalsın (`:focus-visible`).
- Metin kontrastı en az 4.5:1.
- Yalnızca ikon içeren butonlara `aria-label` ver.

## Bitirirken
- Hangi dosyada ne değiştirdiğini listele.
- Yeni değişken veya yeni renk eklemediğini doğrula.
- `npm run lint` ve `npm run build` çalıştır.