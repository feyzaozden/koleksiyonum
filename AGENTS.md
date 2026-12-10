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
- Renk içerik türünü gösterir: kitap, film, dizi, müzik. Öğeye `data-type` ver, içinde `var(--type)` ve `var(--type-soft)` kullan.
- Durum (bekleyen / devam eden / biten) renkle değil biçimle gösterilir: bekleyen = çerçeveli rozet, devam eden = dolgulu nokta + açık zeminli rozet, biten = onay ikonu + rozet.
- Durum etiketleri türe göre değişir: İzlenecek / İzleniyor / İzlendi (film, dizi), Okunacak / Okunuyor / Okundu (kitap), Dinlenecek / Dinleniyor / Dinlendi (müzik). "Bekliyor / Devam / Tamam" kullanılmaz.
- Ana eylem butonu `--forest`. Bir ekranda en fazla bir dolu ana buton olsun.

## Bileşenler
- İkon: yalnızca `lucide-react`. Arayüzde emoji kullanma.
- Çip ve rozet: tek boyut, `--control-h` yükseklik, `--radius-pill`. Seçili çip = `--forest` zemin + `--text-on-dark` yazı.
- Kart: `--surface` zemin, 1px `--line` kenar, `--radius-md`. Gölge yok; hover'da `--shadow-lift`.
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