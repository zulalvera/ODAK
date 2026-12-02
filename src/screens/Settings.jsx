import { useState } from 'react';
import { useStore, update, uid } from '../lib/store.js';
import { dayKey } from '../lib/time.js';
import { projectById, freeColor, canAddProject } from '../lib/projects.js';
import { chime, buzz, unlockAudio, askNotifyPermission } from '../lib/alerts.js';
import { useAuth, signOut, deleteAccount } from '../lib/auth.js';
import { useSyncStatus, syncNow } from '../lib/sync.js';
import { go } from '../lib/router.js';
import { Glass, Card, Field, Chips, Icon } from '../components/ui.jsx';

const THEMES = [
  { id: 'auto', name: 'Otomatik' },
  { id: 'light', name: 'Açık' },
  { id: 'dark', name: 'Koyu' },
];
const SYNC_TEXT = { idle: '–', syncing: 'Eşitleniyor…', ok: 'Eşitlendi', offline: 'Çevrimdışı · bağlanınca gönderilecek', error: 'Eşitlenemedi · tekrar denenecek' };

export default function Settings() {
  const st = useStore();
  const auth = useAuth();
  const sync = useSyncStatus();
  const s = st.settings;
  const [msg, setMsg] = useState('');
  const set = (k, v) => update((d) => { d.settings[k] = v; });
  const today = st.days[dayKey()];
  const notif = 'Notification' in window ? Notification.permission : 'unsupported';

  const makeDefault = () => {
    if (!today) return;
    update((d) => {
      d.template = today.blocks.map((b) => ({ title: b.title, start: b.start, end: b.end, project: b.project, done: '' }));
    });
    setMsg('Bugünün planı varsayılan oldu. Yeni günler bununla açılır.');
  };

  return (
    <div className="screen settings">
      <header className="top">
        <h1 className="display">Ayarlar</h1>
      </header>

      <div className="set-grid">
        <Card>
          <p className="field-label">Hesap</p>
          {auth.user ? (
            <>
              <div className="toggle">
                <span className="ellipsis">{auth.user.email}</span>
                <button className="link" onClick={syncNow} aria-label="Şimdi eşitle">
                  <Icon name="sync" size={16} />
                </button>
              </div>
              <p className="muted small">{SYNC_TEXT[sync]}. Verilerin hesabında; telefon ve bilgisayar aynı verileri görür.</p>
              <Glass size="sm" onClick={async () => { await signOut(); go('/'); }}>
                <Icon name="out" size={16} /> Çıkış yap
              </Glass>
              <DeleteAccount />
            </>
          ) : (
            <>
              <p className="muted small">
                Hesapsız kullanıyorsun. Veriler sadece bu cihazda. Hesap açarsan buradaki kayıtların hesabına taşınır ve
                diğer cihazlarında da görünür.
              </p>
              <div className="row-btns">
                <Glass variant="tint" tint="c1" size="sm" onClick={() => go('/giris')}>Hesap aç / giriş yap</Glass>
                <Glass variant="ghost" size="sm" onClick={async () => { await signOut(); go('/'); }}>Çık</Glass>
              </div>
            </>
          )}
        </Card>

        <Card>
          <Field label="Tema" group>
            <Chips options={THEMES} value={s.theme} onChange={(v) => set('theme', v)} />
          </Field>
        </Card>

        <ProjectsEditor projects={st.projects} />

        <Card>
          <Field label="Yatış hedefi" hint="Akşam kapanışında varsayılan olarak gelir.">
            <input type="time" value={s.bedtime} onChange={(e) => set('bedtime', e.target.value)} />
          </Field>
          <div className="two">
            <Field label="Kontrol en az (dk)">
              <input type="number" min="5" max="90" inputMode="numeric" value={s.checkMin}
                onChange={(e) => set('checkMin', clamp(e.target.value, 5, 90))} />
            </Field>
            <Field label="Kontrol en çok (dk)">
              <input type="number" min="5" max="120" inputMode="numeric" value={s.checkMax}
                onChange={(e) => set('checkMax', clamp(e.target.value, 5, 120))} />
            </Field>
          </div>
          <p className="muted small">"Şu an çalışıyor musun?" bu aralıkta rastgele gelir.</p>
        </Card>

        <Card>
          <Toggle label="Ses" on={s.sound} onChange={(v) => set('sound', v)}>
            <button className="link" onClick={() => { unlockAudio(); setTimeout(() => chime('check'), 60); }}>Dene</button>
          </Toggle>
          <Toggle label="Titreşim" on={s.vibrate} onChange={(v) => set('vibrate', v)}>
            <button className="link" onClick={buzz}>Dene</button>
          </Toggle>
          <div className="toggle">
            <span>Bildirim izni</span>
            {notif === 'granted' ? (
              <span className="muted small">Açık</span>
            ) : notif === 'denied' ? (
              <span className="muted small">Kapalı (tarayıcı ayarından aç)</span>
            ) : notif === 'unsupported' ? (
              <span className="muted small">Desteklenmiyor</span>
            ) : (
              <button className="link" onClick={async () => { await askNotifyPermission(); setMsg(''); }}>İzin ver</button>
            )}
          </div>
          <p className="muted small">
            Uyarılar uygulama açıkken garantili. Blok sırasında ekran açık kalır; ekranı kilitlersen ya da uygulamadan
            çıkarsan uyarı gecikebilir. Titreşim bilgisayarda ve iPhone'da yok.
          </p>
        </Card>

        <Card>
          <p className="field-label">Varsayılan plan</p>
          <ul className="tpl">
            {st.template.map((b, i) => (
              <li key={i}>
                <span className="row-dot" style={{ '--c': `var(--p-${projectById(b.project, st).color})` }} />
                <span className="mono">{b.start}–{b.end}</span>
                <span>{b.title}</span>
                <span className="muted small">{projectById(b.project, st).name}</span>
              </li>
            ))}
          </ul>
          <Glass size="sm" onClick={makeDefault}>Bugünün planını varsayılan yap</Glass>
          {msg && <p className="muted small">{msg}</p>}
        </Card>

        <Card>
          <p className="muted small">
            Gün 05:00'te döner: gece 03:00'te yaptıkların hâlâ "bugün" sayılır.
            {auth.user ? ' Veriler hesabında saklanır ve bu cihazda da kopyası durur, internetsiz çalışır.' : ' Veriler sadece bu cihazda durur.'}
          </p>
        </Card>
      </div>
    </div>
  );
}

// Projeler: sıra = öncelik. Renk projeye bir kez atanır, sıra değişince değişmez.
function ProjectsEditor({ projects }) {
  const [name, setName] = useState('');
  const move = (i, dir) =>
    update((d) => {
      const j = i + dir;
      if (j < 0 || j >= d.projects.length) return;
      [d.projects[i], d.projects[j]] = [d.projects[j], d.projects[i]];
    });
  const rename = (i, v) => update((d) => { d.projects[i].name = v; });
  const remove = (i) => update((d) => { d.projects.splice(i, 1); });
  const add = () => {
    const n = name.trim();
    if (!n || !canAddProject(projects)) return;
    update((d) => { d.projects.push({ id: uid(), name: n, color: freeColor(d.projects) }); });
    setName('');
  };
  return (
    <Card>
      <p className="field-label">Projeler · öncelik sırası</p>
      <p className="muted small">Geçmiş ekranı zamanının nereye gittiğini bu sırayla karşılaştırır. En fazla 4 proje + "Diğer".</p>
      <ul className="proj-list">
        {projects.map((p, i) => (
          <li key={p.id}>
            <span className="mono muted">{i + 1}</span>
            <span className="row-dot" style={{ '--c': `var(--p-${p.color})` }} />
            <input value={p.name} aria-label={`${i + 1}. proje adı`} onChange={(e) => rename(i, e.target.value)} />
            <button className="icon-btn sm" aria-label="Yukarı" disabled={i === 0} onClick={() => move(i, -1)}>
              <span style={{ transform: 'rotate(180deg)', display: 'inline-flex' }}><Icon name="down" size={16} /></span>
            </button>
            <button className="icon-btn sm" aria-label="Aşağı" disabled={i === projects.length - 1} onClick={() => move(i, 1)}>
              <Icon name="down" size={16} />
            </button>
            <button className="icon-btn sm" aria-label="Sil" onClick={() => remove(i)}>
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
      {canAddProject(projects) && (
        <div className="row-btns">
          <input className="inline-input" value={name} placeholder="Yeni proje" onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Glass size="sm" disabled={!name.trim()} onClick={add}><Icon name="plus" size={16} /> Ekle</Glass>
        </div>
      )}
      <p className="muted small">Silinen projenin blokları "Diğer" sayılır.</p>
    </Card>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="link danger-link" onClick={() => setOpen(true)}>Hesabımı ve verilerimi sil</button>;
  return (
    <div className="danger-box">
      <p className="small">Tüm planların, kayıtların ve görsellerin kalıcı olarak silinir. Geri alınamaz. Onaylamak için <b>SİL</b> yaz.</p>
      <input className="inline-input" value={text} onChange={(e) => setText(e.target.value)} aria-label="Onay" />
      {err && <p className="error small">{err}</p>}
      <div className="row-btns">
        <Glass variant="ghost" size="sm" onClick={() => setOpen(false)}>Vazgeç</Glass>
        <Glass size="sm" className="danger" disabled={text.trim() !== 'SİL' || busy}
          onClick={async () => { setBusy(true); try { await deleteAccount(); go('/'); } catch (e) { setErr(e.message); setBusy(false); } }}>
          Kalıcı olarak sil
        </Glass>
      </div>
    </div>
  );
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, Number(v) || a));

function Toggle({ label, on, onChange, children }) {
  return (
    <div className="toggle">
      <span>{label}</span>
      <span className="toggle-right">
        {children}
        <button className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
          <i />
        </button>
      </span>
    </div>
  );
}
