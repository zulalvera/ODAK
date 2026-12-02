# Odak

Günde 2-3 odak bloğunu gerçekten başlatıp bitirmek için kişisel uygulama. Telefona "uygulama gibi" kurulur, internetsiz çalışır, veriler sadece telefonda durur.

---

## Telefona kurulum (Android)

Uygulama yayına alındıktan sonra:

1. Telefonda **Chrome** ile şu adresi aç: `https://KULLANICI-ADIN.github.io/odak/`
2. Sağ üstteki **⋮** menüsüne dokun → **Uygulamayı yükle** (bazı telefonlarda **Ana ekrana ekle**).
3. Ana ekranda **Odak** ikonu çıkar. Bundan sonra hep oradan aç.
4. İlk "Başla"da bildirim izni sorulur → **İzin ver**.
5. Bir kez internetle açtıktan sonra internetsiz de çalışır.

> Önemli: Verilerin telefondaki bu uygulamanın içinde durur. Chrome'da "site verilerini temizle" dersen ya da uygulamayı kaldırırsan kayıtlar silinir.

---

## Yayına alma (GitHub Pages, ücretsiz) — ilk kez

Kod bilmen gerekmiyor. Bir kere yapılır.

1. **GitHub hesabı aç:** https://github.com/signup (varsa geç).
2. **Boş bir depo (repository) oluştur:** https://github.com/new
   - Repository name: `odak`
   - **Public** seç (ücretsiz Pages için gerekli; herkese açık olan sadece kod, senin verilerin değil).
   - Başka hiçbir kutuyu işaretleme → **Create repository**.
3. **Kodu gönder:** Claude'a "Odak'ı GitHub'a gönder, kullanıcı adım: ___" de. Claude şu komutları çalıştırır, ilk seferde tarayıcıda GitHub girişi açılır, onaylarsın:
   ```
   git remote add origin https://github.com/KULLANICI-ADIN/odak.git
   git push -u origin main
   ```
4. **Pages'i aç:** GitHub'da depoda **Settings → Pages → Build and deployment → Source: GitHub Actions** seç.
5. **Actions** sekmesinde "Yayınla" işi yeşil tik olunca (1-2 dk) adres hazır:
   `https://KULLANICI-ADIN.github.io/odak/`

### Güncelleme

Kodda değişiklik olunca sadece `git push` yeterli. Site 1-2 dakikada güncellenir, telefondaki uygulama bir sonraki açılışta yeni sürümü kendisi alır (gerekirse uygulamayı kapatıp iki kez aç).

Depo adını `odak` dışında bir şey yaparsan da çalışır, adres o adla değişir.

---

## Bilgisayarda deneme

```
cd C:\Users\zulal\Odak
npm install      # sadece ilk sefer
npm run dev
```
Terminalde çıkan `http://localhost:5173/odak/` adresini aç. Aynı Wi-Fi'daki telefondan `Network:` satırındaki adresle de açılabilir (ama "uygulama olarak yükle" ve bildirimler için https gerekir, yani yayındaki adres).

---

## Nasıl çalışır

- **Bugün:** O anki ya da sıradaki blok büyük görünür. Saati gelince **Başla**. Bitti tanımı yazılmamışsa önce onu ister.
- **İlk 5 dakika:** "Sadece dosyayı aç ve 5 dakika çalış." 5 dk sonra "Devam mı?" sorar. Bu 5 dakika odak süresine sayılır.
- **Odak sayacı:** Blok süresi kadar geri sayar, ekran açık kalır. **Dağıldım** → sebep seç, sayaç durur → **Geri döndüm**.
- **Font / referans arıyorum:** En fazla 15 dakika. Dolunca "Seç ve geç." ekranı.
- **Kontrol:** 20-35 dakikada bir rastgele "Şu an çalışıyor musun?" (ses + titreşim + tam ekran). Aralık Ayarlar'dan değişir.
- **Blok sonu:** "Bitti tanımına ulaştın mı?" Evet / Kısmen / Hayır. Kısmen ve Hayır'da tek satır "ne eksik kaldı?"
- **Sabah:** "Kalktım" uyanma saatini kaydeder (sonradan düzeltilebilir) + günün 1 numaralı işi.
- **Akşam:** "Günü kapat" → bugün ne bitti, yarının tek önceliği, yatış hedefi → "Ekranı kapat." Yarının önceliği ertesi sabah 1 numaralı iş olarak gelir.
- **Geçmiş:** Haftalık özet, öncelik sırası ile gerçek süre karşılaştırması, kalkıştan ilk işe geçen süre, kesinti sebepleri, gün gün detay.

---

## Bildirimler hakkında (açık konuşalım)

| Durum | Ne olur |
|---|---|
| Uygulama açık, ekran açık (blok sırasında ekran zaten açık tutulur) | Ses + titreşim + tam ekran uyarı **garantili** |
| Uygulama açık ama başka uygulamaya geçtin | Bildirim + titreşim gelir ama Chrome arka plandaki sayfayı yavaşlatabildiği için **gecikebilir** |
| Uygulama kapalı / ekran kilitli | Web uygulaması kendi kendine **çalamaz**. Sunucusuz zamanlanmış bildirim web'de yok. |

Seçenekler:
- **(a) Şimdilik:** Bugün ekranındaki **Alarmlar** düğmesi, blok başlangıç saatlerini listeler. Telefonun Saat uygulamasında bunları bir kez "her gün" alarmı olarak kur.
- **(b) İleride:** Uygulamayı Capacitor ile gerçek Android uygulamasına çevirip yerel bildirim (uygulama kapalıyken de çalan) eklemek. Kod büyük ölçüde aynı kalır. MVP sonrası istersen yapılır.

---

## Teknik kararlar

- **Vite + React** (sade HTML/JS yerine): ekran ve durum sayısı (sayaç, kesinti, kontrol, değerlendirme, geçmiş) sade JS'de dağınıklaşırdı. Bağımlılık az: React, Vite, PWA eklentisi, iki font. Tailwind yok, CSS elle yazıldı.
- **PWA:** `vite-plugin-pwa` manifest + service worker üretir. Tüm dosyalar önbelleğe alınır, internetsiz açılır.
- **Veri:** `localStorage` (anahtar `odak.v1`). Veri küçük, senkron ve basit. Tarayıcıdan "kalıcı depolama" istenir.
- **Fontlar:** Fraunces (yumuşak serif, başlıklar ve sayaç) + Instrument Sans (arayüz). Pakete gömülü, internetsiz çalışır.
- **Görsel dil:** Sıcak kâğıt zemin + bulanık ışık lekeleri üzerinde "liquid glass" butonlar ve kartlar (buzlu cam, üst parlama, dokunulan yerde ışık, basınca yaylanma). 21st.dev'deki liquid glass butonlardan ilham alındı; kaynak kodları API anahtarı istediği için kopyalanmadı, aynı etki CSS ile yazıldı.
- **Proje renkleri** renk körlüğü testinden geçti (açık ve koyu tema ayrı ayrı). "Diğer" bilerek gri.

## Varsayımlar (brief'te net olmayanlar)

- **Gün 05:00'te döner.** Gece 03:00'te yaptıkların hâlâ "bugün" sayılır. 00:30 yatış hedefi de bugüne ait.
- **Sayaç = planlanan blok süresi kadar odak.** Geç başlarsan blok tam süre sürer (13:25'te başlayan 90 dk'lık blok 14:55'te biter). Dağıldığın süre sayılmaz, blok o kadar uzar. Sebep: "plan saatine kadar" saymak, geç başlamayı ödüllendirirdi.
- **"Molanın içindeyim"** cevabı sayacı durdurur ve "mola" kesintisi olarak kaydeder.
- **"Hayır, dağıldım"** cevabı da sayacı durdurur (Dağıldım butonu gibi), kaynağı "kontrol" olarak kaydedilir.
- **Araştırma süresi odak süresine sayılır** (iş parçası), ayrıca kaç kez yapıldığı ve 15 dk'yı aşıp aşmadığı kaydedilir. Araştırma sırasında kontrol sorusu gelmez, araştırma bitince gelir.
- **Yeni gün varsayılan planla açılır** (13:00 Davetiye, 15:00 İçerik, 20:30 Alperen + Nexus). "Yarına kopyala" yaparsan yarın o planla açılır. Ayarlar'dan "Bugünün planını varsayılan yap" da var.
- **Bitti tanımı** blok kaydederken zorunlu değil, **Başla'ya basarken zorunlu** (varsayılan planda boş geldiği için).
- **Uygulama arka planda kalıp blok süresi geçerse** odak süresi blok süresiyle sınırlanır (şişirilmiş veri olmasın).
- **Yatış saati ölçülmüyor,** sadece akşam kapanış saati kaydediliyor. Geçmiş'te "kapanış 01:40 · hedef 00:30" olarak görünür.

---

## Sonra (MVP bittikten sonra, sorarak)

- Verileri JSON olarak dışa / içe aktarma (yedek)
- Claude'a yapıştırılacak "günlük rapor" metni (tek tuşla kopyala)
- Haftalık plan şablonları
- Ana ekran widget'ı (PWA'da yok, Capacitor gerekir)
- Capacitor ile native Android + uygulama kapalıyken çalan yerel bildirim
