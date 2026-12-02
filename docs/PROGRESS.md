# Odak · ilerleme

## 2026-12-02 · v1 MVP (yayında)
Brief'teki A–G'nin hepsi. https://zulalvera.github.io/ODAK/ (repo zulalvera/ODAK, Pages = GitHub Actions, her push otomatik yayınlar).

## 2026-12-02 · v2: çok kullanıcılı ürün
Zülal'in kararları: başkaları da kullanacak · giriş Supabase · vision board = görsel + yazı + proje bağlantısı.

Yapıldı:
- Tanıtım sayfası (#/), giriş/kayıt/şifre sıfırlama (#/giris), ilk kurulum (öncelikler → varsayılan plan)
- Hesapsız mod (cihazda) + hesaplı mod (Supabase eşitleme, docs tablosu, RLS) + hesap silme
- Kullanıcıya özel projeler (en fazla 4 + Diğer), Ayarlar'da düzenleme
- Planla: Gün / Hafta (hedefler, boş günleri doldur) / Ay (ısı takvimi, hedefler)
- Vision board (görsel küçültme, IndexedDB / Supabase Storage, projeye bağlı aylık odak)
- Günlük verim: Bugün kartı + Geçmiş'te gün gün grafik
- Bilgisayar düzeni: yan menü, iki sütun, ortada pencere olarak alt sayfalar
- Eski v1 kayıtları otomatik taşınıyor (Davetiye/Sosyal/Alperen/Nexus projeleriyle)
- Telefon + bilgisayar boyutunda uçtan uca test, konsol hatası yok (hesapsız mod)

Bekleyen:
- [ ] Zülal: Supabase projesi + schema.sql + URL ayarları, URL + publishable key'i gönder
- [ ] .env.production yaz, yayınla, hesaplı modu iki cihazda test et (eşitleme, görsel, hesap silme)
- [ ] Başkalarına açmadan önce: Resend SMTP (alan adı gerekir), KVKK metni
- [ ] Telefonda kabul testi

Sonra listesi README'nin sonunda.
