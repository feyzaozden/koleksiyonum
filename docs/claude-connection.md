# Claude bağlantısı

Yöneticinin kendi Claude hesabını siteye salt okunur bağlar. API anahtarı, ücretli hizmet veya ek paket yoktur; sorular Claude aboneliğinin içinde yanıtlanır.

- **Adres:** `POST /api/collection/claude` (MCP, Streamable HTTP). `/api/collection/*` zaten açık olduğu için Caddy değişikliği gerekmez.
- **Kod:** `backend/src/claude.js`, `backend/migrations/044_claude_connection.sql`, `src/independent/ClaudeConnection.jsx` (Admin → Claude bağlantısı).
- **Protokol:** 2026-07-28 (el sıkışmasız) ile 2025-11-25 ve 2025-06-18 (`initialize`) aynı adresten yanıtlanır.

## Yetki

`Authorization: Bearer kol_…` gerekir; site oturumu burada çalışmaz. Anahtar bir kez gösterilir, veritabanında yalnızca sha256 özeti durur. Her istekte sahibinin hâlâ etkin bir yönetici olduğu denetlenir. Yeni anahtar eskisini geçersiz kılar. Araç çağrısı sınırı 15 dakikada 100'dür. Test ve canlı sitenin anahtarları ayrıdır.

## Giden ve gitmeyen veri

- Gider: tür, içerik adı, eser sahibi, yıl, durum, puan, eklenme / başlama / bitirme tarihi.
- Gitmez: kullanıcı adı, e-posta, hesap kimliği, not, yorum. Kişiler `Kişi N` diye geçer; numara–ad eşleşmesi yalnızca Admin sayfasında görünür.
- Kişi bazlı bilgi yalnızca yöneticinin kendisi, açık hesaplar ve arkadaşları için verilir ("Ortak içerikler" ile aynı kural). Diğer gizli hesaplar toplam ve ortalamalara katılır; yalnızca tek bir gizli hesapta bulunan içerik listelenmez.

## Araçlar

`genel_bakis`, `icerikler`, `kisiler`, `kisi_icerikleri`, `zevk_uyumu`. Hepsi okur; yazan araç yoktur. Yeni araç eklerken `tests/independentClaude.test.js` içindeki gizlilik denetimini genişlet.
