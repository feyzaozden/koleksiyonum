# Eski şifrelerle giriş

Yeni kayıtlar ve şifre değişiklikleri scrypt kullanır. Aktarılan eski bcrypt hash'leri (`$2a$`, `$2b$`, `$2y$`, maliyet 4–14) de doğrulanır. Kullanıcının açık şifresi kaydedilmez veya loglanmaz.

Başarılı bcrypt girişinde, girilen şifre UTF-8 olarak en fazla 72 baytsa yeni bir scrypt hash'i hesaplanır. `020_legacy_passwords.sql` içindeki fonksiyon mevcut beklenen hash'i kontrol ederek oturum açma ve hash güncellemesini aynı transaction içinde yapar. Şifre bu sırada değiştirilmişse veya hesap durdurulmuş/doğrulanmamışsa geçiş yapılmaz. Başarılı geçiş tek giriş olayı üretir. Sonraki giriş scrypt kullanır.

Bcrypt yalnız ilk 72 baytı ayırt eder. Daha uzun girişlerde otomatik scrypt dönüşümü yapılmaz; eski doğrulama davranışı korunur. Kullanıcı normal şifre değiştirme/sıfırlama akışını kullanınca yeni şifresi scrypt ile saklanır. Bu sınır karakter sayısı değildir; Türkçe karakterler birden fazla bayt olabilir.

`bcryptjs` 3.0.3 backend bağımlılığıdır. Hash maliyeti üstten sınırlandırılmıştır; eşzamanlı parola işlemleri mevcut iki işlem sınırını paylaşır. Geçersiz/bilinmeyen hash'ler mevcut başarısız doğrulama yolunu kullanır. Destek aralığı dışındaki eski hash'ler aktarım sırasında raporlanmalıdır.

Dosyalar: `backend/src/password.js` doğrulama; `backend/src/auth.js` başarılı girişte geçiş; `backend/migrations/020_legacy_passwords.sql` atomik oturum ve hash güncellemesi.

`tests/independentLegacyPasswords.test.js`: bcrypt varyantları, yanlış şifre, başarılı geçiş, sonraki scrypt girişi, eski hash ile yarış, durdurulmuş hesap, UTF-8 72 bayt sınırı ve geçersiz yeni hash.

Bu geliştirme tek başına gerçek kullanıcıları taşımaz. Veri provasındaki hesaplarda hash aktarımı ve ardından ayrı PostgreSQL üzerinde uçtan uca doğrulama ayrıca tamamlanmalıdır.
