import { useState } from 'react';
import { useStore, update } from '../lib/store.js';
import { dayKey } from '../lib/time.js';
import { projectById } from '../lib/constants.js';
import { chime, buzz, unlockAudio, askNotifyPermission } from '../lib/alerts.js';
import { Glass, Card, Field, Chips } from '../components/ui.jsx';

const THEMES = [
  { id: 'auto', name: 'Otomatik' },
  { id: 'light', name: 'Açık' },
  { id: 'dark', name: 'Koyu' },
];

export default function Settings() {
  const st = useStore();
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
    <div className="screen">
      <header className="top">
        <h1 className="display">Ayarlar</h1>
      </header>

      <Card>
        <Field label="Tema" group>
          <Chips options={THEMES} value={s.theme} onChange={(v) => set('theme', v)} />
        </Field>
      </Card>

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
          çıkarsan uyarı gecikebilir.
        </p>
      </Card>

      <Card>
        <p className="field-label">Varsayılan plan</p>
        <ul className="tpl">
          {st.template.map((b, i) => (
            <li key={i}>
              <span className="row-dot" style={{ '--c': `var(--p-${b.project})` }} />
              <span className="mono">{b.start}–{b.end}</span>
              <span>{b.title}</span>
              <span className="muted small">{projectById(b.project).short}</span>
            </li>
          ))}
        </ul>
        <Glass size="sm" onClick={makeDefault}>Bugünün planını varsayılan yap</Glass>
        {msg && <p className="muted small">{msg}</p>}
      </Card>

      <Card>
        <p className="muted small">
          Gün 05:00'te döner: gece 03:00'te yaptıkların hâlâ "bugün" sayılır. Tüm veriler sadece bu telefonda, bu
          uygulamanın içinde durur. Hesap ya da sunucu yok.
        </p>
      </Card>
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
