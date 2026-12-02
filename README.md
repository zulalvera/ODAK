# Odak

Günde 2-3 odak bloğunu gerçekten başlatıp bitirmek için uygulama. Telefonda ve bilgisayarda çalışır; bilgisayarda normal bir web sitesi gibi açılır, istenirse uygulama olarak da kurulur.

**Adres:** https://zulalvera.github.io/ODAK/

- `#/` tanıtım sayfası
- `#/giris` giriş / hesap aç
- `#/app/bugun` uygulama (Bugün · Planla · Vision · Geçmiş · Ayarlar)

İki kullanım şekli var:
- **Hesapsız:** her şey sadece o cihazda (tarayıcının içinde) durur.
- **Hesaplı (Supabase):** veriler hesapta saklanır, telefon ve bilgisayar aynı verileri görür. Hesapsız kayıtlar, hesap açınca hesaba taşınır.

---

## Kurulum: telefon ve bilgisayar

**Android (Chrome):** adresi aç → ⋮ → **Uygulamayı yükle**.

**Bilgisayar:** Adresi tarayıcıda açman yeterli, normal site gibi çalışır. Ayrı pencerede uygulama gibi açılsın istersen:
- Chrome: adres çubuğundaki yükle simgesi → **Yükle**, ya da ⋮ → **Yayınla, kaydet ve paylaş** → **Sayfayı uygulama olarak yükle**.
- Edge: ⋮ → **Uygulamalar** → **Bu siteyi uygulama olarak yükle**.

**iPhone (Safari):** Paylaş → **Ana Ekrana Ekle**. iPhone'da titreşim yok; ses ve ekran uyarısı var.

---

## Hesap sistemi kurulumu (Supabase) — bir kez

Hesap sistemi kurulana kadar uygulama hesapsız modda çalışır.

1. **Hesap aç:** https://supabase.com → **Start your project** → GitHub ile giriş yapabilirsin.
2. **Proje oluştur:** **New project**
   - Name: `odak`
   - Database password: **Generate a password** (bir yere kaydet, uygulama için gerekmiyor)
   - Region: **Central EU (Frankfurt)**
   - **Create new project** → 1-2 dk bekle.
3. **Veritabanını kur:** Sol menü **SQL Editor** → **New query** → bu depodaki [`supabase/schema.sql`](supabase/schema.sql) dosyasının tamamını yapıştır → **Run**. "Success" yazmalı.
4. **Adresleri ayarla:** **Authentication → URL Configuration**
   - Site URL: `https://zulalvera.github.io/ODAK/`
   - Redirect URLs → **Add URL**: `https://zulalvera.github.io/ODAK/` ve `http://localhost:5173/odak/`
5. **Anahtarları al:** **Project Settings → API Keys** (ya da sol üstte **Connect**)
   - **Project URL** (`https://xxxx.supabase.co`)
   - **Publishable key** (`sb_publishable_...`). **Secret key'i asla paylaşma.**
6. Bu ikisini Claude'a gönder. Claude bunları `.env.production` dosyasına yazar ve yayınlar:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_xxxx
   ```
   Publishable key herkese açık olabilir; verileri "satır düzeyi güvenlik" (RLS) korur: herkes sadece kendi verisini görür.

### Başkaları kullanmadan önce: e-posta servisi (zorunlu)

Supabase'in hazır e-posta servisi **sadece proje sahibine** (sana) mail gönderir. Başkalarının kayıt onayı ve şifre sıfırlama maili alabilmesi için ücretsiz bir mail servisi bağlanmalı:

1. https://resend.com hesabı aç (ücretsiz katman yeterli). Kendi alan adın varsa onu doğrula; yoksa önce bir alan adı gerekir.
2. Resend'de **API Keys → Create API key**.
3. Supabase → **Authentication → Emails → SMTP Settings → Enable custom SMTP**:
   - Host `smtp.resend.com` · Port `465` · Username `resend` · Password: Resend API anahtarı
   - Sender email: alan adındaki bir adres (ör. `merhaba@alanadin.com`), Sender name: `Odak`
4. İstersen **Authentication → Emails → Templates** bölümünde mail metinlerini Türkçeleştir.

Alan adı yoksa geçici çözüm: **Authentication → Sign In / Providers → Email → Confirm email** kapatılırsa kayıt maili gerekmez (şifre sıfırlama yine mail ister).

### Google ile giriş (isteğe bağlı)

Google Cloud'da OAuth istemcisi açmak gerekir (Supabase rehberi: Authentication → Providers → Google). Açılınca `.env.production` dosyasına `VITE_GOOGLE_LOGIN=1` eklenir.

### Bilmen gerekenler (ücretsiz plan)

- Ücretsiz projede 500 MB veritabanı, 1 GB dosya depolama, 50.000 aylık aktif kullanıcı var.
- **Bir hafta hiç kullanılmayan ücretsiz proje duraklatılır** (önce mail gelir). Panelden tek tıkla geri açılır. Her gün kullanılınca sorun olmaz.

---

## Yayın (GitHub Pages)

Kod `main` dalına gönderilince GitHub Actions ("Yayınla") uygulamayı derleyip yayınlar (1-2 dk). Telefondaki uygulama bir sonraki açılışta yeni sürümü kendisi alır (gerekirse kapatıp iki kez aç).

## Bilgisayarda geliştirme

```
cd C:\Users\zulal\Odak
npm install      # sadece ilk sefer
npm run dev      # http://localhost:5173/odak/
```

---

## Nasıl çalışır

- **Bugün:** O anki ya da sıradaki blok büyük. **Başla** → bitti tanımı yoksa önce onu ister → **İlk 5 dakika** → "Devam mı?" → odak sayacı (ekran açık kalır). **Dağıldım** (5 sebep) / **Geri döndüm**. **Araştırma** en fazla 15 dk, sonra "Seç ve geç." 20-35 dk'da bir **"Şu an çalışıyor musun?"** Blok sonunda Evet / Kısmen / Hayır + eksik notu. Sağda **bugünün verimi**.
- **Sabah / akşam:** "Kalktım" + 1 numaralı iş. "Günü kapat" → bitenler, yarının tek önceliği, yatış hedefi → "Ekranı kapat."
- **Planla:** **Gün** (herhangi bir günün blokları, varsayılan plan / önceki günü kopyala), **Hafta** (7 gün + en fazla 3 haftalık hedef, boş günleri varsayılan planla doldur), **Ay** (takvim: koyulaştıkça çok odak + en fazla 3 aylık hedef).
- **Vision board:** Görsel + başlık + not. Bir projeye bağlanan kartta "bu ay o projeye verilen odak" görünür.
- **Geçmiş:** Haftalık özet, **günlük verim** (planlanan blok süresi ile gerçek odak, gün gün), öncelik sırası ile gerçek süre, kalkış → ilk iş, kesinti sebepleri, gün detayı.
- **Ayarlar:** Hesap ve eşitleme durumu, **projeler** (isim, öncelik sırası, en fazla 4 + "Diğer"), tema, yatış hedefi, kontrol aralığı, ses/titreşim/bildirim, varsayılan plan, **hesabı ve verileri sil**.

## Bildirimler

| Durum | Ne olur |
|---|---|
| Uygulama açık (blok sırasında ekran açık tutulur) | Ses + titreşim (Android) + tam ekran uyarı garantili |
| Uygulama açık ama başka uygulamadasın | Bildirim gelir ama gecikebilir |
| Uygulama kapalı / ekran kilitli | Web uygulaması çalamaz. **Alarmlar** düğmesindeki saatleri telefonun Saat uygulamasına kur. |

Blok bir cihazda başladıysa uyarılar sadece o cihazda çalar. Diğer cihazda "Bu cihazda devam et" ile devralınır.

---

## Teknik kararlar

- **Vite + React**, Tailwind yok, CSS elle (liquid glass). Fontlar: Fraunces + Instrument Sans, pakete gömülü.
- **PWA:** `vite-plugin-pwa`; internetsiz açılır.
- **Veri:** Her cihazda `localStorage` kopyası (internetsiz çalışma). Hesaplıysa Supabase `docs` tablosuyla eşitlenir: profil, her gün, her plan, her vision kartı ayrı satır; çakışmada **son değiştirilen kazanır**. Eşitleme: değişiklikten ~1 sn sonra gönderim; uygulamaya dönüşte ve 45 sn'de bir çekme.
- **Görseller:** 1400 px'e küçültülüp JPEG. Hesapsız: cihazda (IndexedDB). Hesaplı: Supabase Storage `vision` deposunda, sadece sahibi görebilir; cihazda önbelleği tutulur.
- **Giriş:** Supabase Auth, e-posta + şifre (PKCE). Google isteğe bağlı.
- **Adresler** `#/...` biçiminde: GitHub Pages'te sayfa yenilenince 404 olmasın diye.
- **Proje renkleri** renk körlüğü testinden geçti; renk projeye bir kez atanır, öncelik sırası değişse de değişmez.

## Varsayımlar

- Gün 05:00'te döner (gece 03:00 hâlâ "bugün").
- Sayaç = planlanan blok süresi kadar odak; dağıldığın süre sayılmaz, blok o kadar uzar. Arka planda kalıp süre geçerse odak blok süresiyle sınırlanır.
- "Molanın içindeyim" ve "Hayır, dağıldım" sayacı durdurur.
- Araştırma süresi odağa sayılır; araştırma sırasında kontrol sorusu gelmez.
- Bitti tanımı Başla'da zorunlu, blok kaydederken değil.
- **Verim** = odak süresi ÷ planlanan blok süresi. Gelecek günler verime ve geçmişe sayılmaz.
- Yeni gün varsayılan planla açılır. Yeni kullanıcıda varsayılan plan, ilk kurulumda yazılan ilk 3 işten üretilir (10:00, 14:00, 20:00).
- Hesap açılınca: sunucuda veri yoksa bu cihazdaki eski/hesapsız kayıtlar hesaba taşınır; varsa sunucudaki kullanılır.
- Aynı günü iki cihazda aynı anda düzenlersen son kaydedilen kazanır (nadir durum).

---

## Sonra

- Verileri JSON olarak dışa / içe aktarma
- Claude'a yapıştırılacak "günlük rapor" metni
- Haftalık plan şablonları
- Ana ekran widget'ı ve uygulama kapalıyken çalan bildirim (Capacitor ile native uygulama)
- Başkalarına açmadan önce: KVKK aydınlatma metni ve kullanım koşulları (hukukçuya danışılmalı), kendi alan adı, e-posta servisi (yukarıda)
