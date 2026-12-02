import { useEffect, useState } from 'react';
import { useStore, update } from '../lib/store.js';
import { dayKey, addDays, hmToTs, fmtDur, fmtClock } from '../lib/time.js';
import { useNow } from '../lib/stats.js';
import { Glass, Sheet, Field } from '../components/ui.jsx';

const MARK = { yes: '✓', partial: '~', no: '✗' };

export default function Evening({ open, onClose, onClosed }) {
  const st = useStore();
  const key = dayKey();
  const day = st.days[key];
  const [f, setF] = useState({ done: '', tomorrow: '', bedtime: st.settings.bedtime });

  useEffect(() => {
    if (!open) return;
    const e = day?.evening;
    setF({ done: e?.done || '', tomorrow: e?.tomorrow || '', bedtime: e?.bedtime || st.settings.bedtime });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || !day) return null;
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));

  const save = () => {
    update((d) => {
      d.days[key].evening = { ...f, done: f.done.trim(), tomorrow: f.tomorrow.trim(), closedAt: Date.now() };
      // Yarının önceliği yarının "1 numaralı iş" alanına yazılır.
      // Yarın henüz oluşmadıysa, gün açılırken bu akşamdan otomatik alınır.
      const t = d.days[addDays(key, 1)];
      if (t && !t.top1 && f.tomorrow.trim()) t.top1 = f.tomorrow.trim();
    });
    onClosed();
  };

  return (
    <Sheet open onClose={onClose} title="Akşam kapanışı" tall>
      <div className="day-marks">
        {day.blocks.map((b) => (
          <span key={b.id} className={`mark st-${b.result || 'none'}`}>
            {MARK[b.result] || '·'} {b.title}
          </span>
        ))}
      </div>
      <Field label="Bugün ne bitti?">
        <textarea rows={3} value={f.done} placeholder="kısa, somut" onChange={set('done')} />
      </Field>
      <Field label="Yarının tek önceliği" hint="Yarın sabah ana ekranda 1 numaralı iş olarak görünür.">
        <input value={f.tomorrow} placeholder="ör. davetiye sitesini yayına al" onChange={set('tomorrow')} />
      </Field>
      <Field label="Yatış hedefi">
        <input type="time" value={f.bedtime} onChange={set('bedtime')} />
      </Field>
      <Glass variant="tint" tint="nexus" size="lg" className="wide" onClick={save}>
        Günü kapat
      </Glass>
    </Sheet>
  );
}

// Kapanıştan sonra: sakin, karanlık "ekranı kapat" ekranı
export function Closed({ onDismiss }) {
  const st = useStore();
  const now = useNow(30000);
  const key = dayKey(now);
  const ev = st.days[key]?.evening || st.days[addDays(key, -1)]?.evening;
  const bedtime = ev?.bedtime || st.settings.bedtime;
  const target = hmToTs(key, bedtime);
  const diff = target - now;
  return (
    <div className="closed" onDoubleClick={onDismiss}>
      <div className="closed-inner">
        <p className="eyebrow">Gün kapandı · {fmtClock(now)}</p>
        <h1 className="display xl">Ekranı kapat.</h1>
        <p className="lead">
          Yatış hedefi <span className="mono">{bedtime}</span>
          <br />
          <span className="muted">{diff >= 0 ? `${fmtDur(diff)} var` : `hedefi ${fmtDur(-diff)} geçtin`}</span>
        </p>
        {ev?.tomorrow && (
          <p className="muted">
            Yarın önce: <strong>{ev.tomorrow}</strong>
          </p>
        )}
      </div>
      <button className="link closed-back" onClick={onDismiss}>Uygulamaya dön</button>
    </div>
  );
}

