import { useAuth, continueAsGuest } from '../lib/auth.js';
import { accountsEnabled } from '../lib/supabase.js';
import { go } from '../lib/router.js';
import { Glass, Ring, Icon } from '../components/ui.jsx';

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <circle cx="256" cy="256" r="150" fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="48" />
      <path d="M256 106 A150 150 0 1 1 115.9 202.4" fill="none" stroke="var(--p-c1)" strokeWidth="48" strokeLinecap="round" />
      <circle cx="256" cy="256" r="34" fill="currentColor" />
    </svg>
  );
}

const STEPS = [
  {
    n: '1',
    t: 'Günde 2-3 blok planla',
    d: 'Her bloğa saat, proje ve bir "bitti tanımı" yazarsın. "Üzerinde çalış" değil: "1 tasarım export edildi".',
  },
  {
    n: '2',
    t: 'Sadece 5 dakika başla',
    d: 'Başla dediğinde ilk adım küçülür: dosyayı aç, 5 dakika çalış. Sonra "Devam mı?" Başlamak en zor kısım.',
  },
  {
    n: '3',
    t: 'Dağıldığında dürüst ol',
    d: 'Tek dokunuşla "Dağıldım" ve sebebi. Arada rastgele "Şu an çalışıyor musun?" diye sorar. Araştırma en fazla 15 dakika.',
  },
  {
    n: '4',
    t: 'Gerçeği gör',
    d: 'Ne kadar odaklandın, kaç kez bölündün, kalkıştan ilk işe kaç saat geçti. Öncelik sıran ile zamanının gittiği yer yan yana.',
  },
];

const MORE = [
  { icon: 'plan', t: 'Gün, hafta, ay', d: 'Haftaya ve aya en fazla 3 hedef. Takvimde hangi gün ne kadar odaklandığın.' },
  { icon: 'vision', t: 'Vision board', d: 'Görsel ve cümleyle hedeflerin. Bir projeye bağla, bu ay ona verdiğin süre kartta görünsün.' },
  { icon: 'chart', t: 'Günlük verim', d: 'Planladığın süre ile gerçek odak süresi, gün gün.' },
  { icon: 'moon', t: 'Akşam kapanışı', d: 'Bugün ne bitti, yarının tek önceliği, yatış saati. Sonra: "Ekranı kapat."' },
];

export default function Landing() {
  const auth = useAuth();
  const inApp = auth.user || auth.guest;
  const start = () => go(inApp ? '/app/bugun' : accountsEnabled ? '/giris/kayit' : '/giris');
  const tryGuest = () => {
    continueAsGuest();
    go('/app/bugun');
  };

  return (
    <div className="landing">
      <nav className="lnav">
        <a className="brand" href="#/">
          <Logo /> <span>Odak</span>
        </a>
        <div className="lnav-links">
          <a href="#nasil" onClick={(e) => { e.preventDefault(); document.getElementById('nasil')?.scrollIntoView({ behavior: 'smooth' }); }}>Nasıl çalışır</a>
          <a href="#gizlilik" onClick={(e) => { e.preventDefault(); document.getElementById('gizlilik')?.scrollIntoView({ behavior: 'smooth' }); }}>Gizlilik</a>
          {inApp ? (
            <Glass size="sm" onClick={() => go('/app/bugun')}>Uygulamaya git</Glass>
          ) : (
            <Glass size="sm" onClick={() => go('/giris')}>Giriş yap</Glass>
          )}
        </div>
      </nav>

      <section className="lhero">
        <div className="lhero-text">
          <p className="eyebrow">Odak planlayıcı</p>
          <h1 className="display xl">
            Günde 2-3 blok.
            <br />
            Gerçekten başla,
            <br />
            gerçekten bitir.
          </h1>
          <p className="lead-left">
            Odak bir yapılacaklar listesi değil. Uygulamayı açınca tek bir şey görürsün: şimdi ne yapmalıyım? Puan,
            rozet, motivasyon cümlesi yok. Sadece ne kadar odaklandığın ve kaç kez bölündüğün.
          </p>
          <div className="row-btns wrap">
            <Glass variant="tint" tint="c1" size="lg" onClick={start}>
              {inApp ? 'Uygulamaya git' : 'Ücretsiz başla'} <Icon name="arrow" size={18} />
            </Glass>
            {!inApp && (
              <Glass size="lg" onClick={tryGuest}>Hesapsız dene</Glass>
            )}
          </div>
          <p className="muted small">Telefonda ve bilgisayarda çalışır. Ana ekrana eklenir, internetsiz de açılır.</p>
        </div>

        <div className="lhero-visual" aria-hidden="true">
          <div className="mock">
            <p className="mock-title">Tasarım</p>
            <p className="muted small">başladın 13:05 · 5 dk geç · 0 kesinti</p>
            <div className="mock-ring" style={{ '--c': 'var(--p-c1)' }}>
              <Ring progress={0.38} size={220}>
                <span className="timer">55:42</span>
                <span className="muted small">kaldı</span>
              </Ring>
            </div>
            <p className="done-def">
              <span>Bitti sayılır eğer</span>1 tasarım export edildi
            </p>
            <span className="g g-tint g-lg wide" style={{ '--tint': 'var(--p-c1)' }}>
              <span className="g-label">Dağıldım</span>
            </span>
          </div>
          <div className="mock-float">
            <p className="eyebrow">Kontrol · 13:41</p>
            <p className="mock-q">Şu an çalışıyor musun?</p>
            <div className="mock-btns">
              <span className="g g-tint g-sm" style={{ '--tint': 'var(--p-c1)' }}><span className="g-label">Evet</span></span>
              <span className="g g-sm"><span className="g-label">Hayır</span></span>
            </div>
          </div>
        </div>
      </section>

      <section className="lsection" id="nasil">
        <h2 className="display">Nasıl çalışır</h2>
        <div className="steps">
          {STEPS.map((s) => (
            <div key={s.n} className="card step">
              <span className="step-n mono">{s.n}</span>
              <h3>{s.t}</h3>
              <p className="muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lsection">
        <h2 className="display">Ve gerisi</h2>
        <div className="more">
          {MORE.map((m) => (
            <div key={m.t} className="card more-item">
              <Icon name={m.icon} size={22} />
              <h3>{m.t}</h3>
              <p className="muted">{m.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lsection lquote">
        <p className="display">
          "Saatlerdir font arıyorum."
          <br />
          <span className="muted">Araştırma, çalışıyormuş gibi hissettiren bir kaçış olmasın. 15 dakika. Seç ve geç.</span>
        </p>
      </section>

      <section className="lsection" id="gizlilik">
        <h2 className="display">Gizlilik</h2>
        <div className="card privacy">
          <p>
            <strong>Hesapsız kullanırsan</strong> her şey sadece kendi cihazında durur. Hiçbir şey bize gelmez.
          </p>
          <p>
            <strong>Hesap açarsan</strong> planların, kayıtların ve vision board görsellerin hesabında saklanır ki
            telefonda ve bilgisayarda aynı verileri gör. Verilerini sadece sen görebilirsin; kimseyle paylaşılmaz,
            satılmaz, reklam yok. Hesabını istediğin an Ayarlar'dan tüm verilerinle birlikte silebilirsin.
          </p>
        </div>
      </section>

      <section className="lsection lcta">
        <h2 className="display">Bugünün ilk bloğu ne?</h2>
        <div className="row-btns wrap center-row">
          <Glass variant="tint" tint="c1" size="lg" onClick={start}>
            {inApp ? 'Uygulamaya git' : 'Ücretsiz başla'}
          </Glass>
          {!inApp && <Glass size="lg" onClick={tryGuest}>Hesapsız dene</Glass>}
        </div>
      </section>

      <footer className="lfoot">
        <span className="brand small-brand"><Logo size={20} /> Odak</span>
        <span className="muted small">Az özellik, sıfır sürtünme.</span>
      </footer>
    </div>
  );
}
