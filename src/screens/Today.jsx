import { useEffect, useState } from 'react';
import { useStore, update, ensureDay, copyPlanTo } from '../lib/store.js';
import { dayKey, addDays, fmtDate, blockStart, blockEnd, fmtDur, fmtClock, fmtDelta, fmtTimer, hmToTs } from '../lib/time.js';
import { useNow, dayStats } from '../lib/stats.js';
import { remaining, isMine, takeOver } from '../lib/engine.js';
import { Glass, Card, ProjectTag, Sheet, Icon } from '../components/ui.jsx';
import BlockSheet from './BlockSheet.jsx';
import { useStart } from './StartGate.jsx';
import { pvar, colorOf } from '../lib/projects.js';

const RESULT = { yes: 'Bitti', partial: 'Kısmen', no: 'Bitmedi' };

export default function Today({ onOpenSession, onEvening }) {
  const st = useStore();
  const now = useNow(10000);
  const key = dayKey(now);
  const [edit, setEdit] = useState(null); // blok id | 'new'
  const [alarms, setAlarms] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmCopy, setConfirmCopy] = useState(false);
  const { requestStart, gate } = useStart(key);

  useEffect(() => {
    if (!st.days[key]) update((d) => ensureDay(d, key));
  }, [key, st.days]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const day = st.days[key];
  if (!day) return null;
  const sess = st.session;
  const blocks = day.blocks;
  const activeBlock = sess && sess.key === key ? blocks.find((b) => b.id === sess.blockId) : null;
  const hero = activeBlock || blocks.find((b) => b.status === 'planned' && blockEnd(key, b) > now);
  const rest = blocks.filter((b) => b !== hero);
  const allDone = blocks.length > 0 && blocks.every((b) => b.status === 'done' || blockEnd(key, b) <= now);

  const doCopy = () => {
    const tomorrow = addDays(key, 1);
    update((d) => copyPlanTo(d, key, tomorrow));
    setConfirmCopy(false);
    setToast('Plan yarına kopyalandı');
  };
  const askCopy = () => {
    const t = st.days[addDays(key, 1)];
    if (t && t.blocks.length) setConfirmCopy(true);
    else doCopy();
  };

  return (
    <div className="screen today">
      <header className="top">
        <div>
          <p className="eyebrow">{fmtDate(key)}</p>
          <h1 className="display">Şimdi ne yapmalıyım?</h1>
        </div>
        <span className="clock">{fmtClock(now)}</span>
      </header>

      <div className="cols">
      <div className="col-a">
      <Morning day={day} dayKeyStr={key} />

      {sess && sess.key !== key && (
        <Glass className="wide" onClick={onOpenSession}>Devam eden blok var · aç</Glass>
      )}

      {hero ? (
        <Hero
          b={hero}
          k={key}
          now={now}
          sess={activeBlock ? sess : null}
          busy={!!sess && !activeBlock}
          onStart={() => requestStart(hero)}
          onOpen={onOpenSession}
          onEdit={() => setEdit(hero.id)}
        />
      ) : (
        <Card className="hero hero-empty">
          {blocks.length === 0 ? (
            <>
              <p className="hero-label">Bugün plan yok</p>
              <p className="muted">Bir blok ekle. 2-3 blok yeterli.</p>
              <Glass variant="tint" tint="c1" onClick={() => setEdit('new')}>Blok ekle</Glass>
            </>
          ) : (
            <>
              <p className="hero-label">{allDone ? 'Bugünün blokları bitti' : 'Sırada blok yok'}</p>
              <p className="muted">Günü kapat, yarının tek önceliğini yaz.</p>
              <Glass variant="tint" tint="c4" onClick={onEvening}>Günü kapat</Glass>
            </>
          )}
        </Card>
      )}
      </div>

      <div className="col-b">
      <DayEfficiency k={key} day={day} sess={sess} now={now} />

      {rest.length > 0 && (
        <section className="list">
          {rest.map((b) => (
            <Row
              key={b.id}
              b={b}
              k={key}
              now={now}
              canStart={!sess}
              onStart={() => requestStart(b)}
              onEdit={() => setEdit(b.id)}
            />
          ))}
        </section>
      )}

      <div className="actions">
        <Glass size="sm" onClick={() => setEdit('new')}>
          <Icon name="plus" size={18} /> Blok ekle
        </Glass>
        <Glass size="sm" onClick={askCopy}>
          <Icon name="copy" size={18} /> Yarına kopyala
        </Glass>
        <Glass size="sm" onClick={() => setAlarms(true)}>
          <Icon name="alarm" size={18} /> Alarmlar
        </Glass>
      </div>

      <Closing day={day} onEvening={onEvening} now={now} hasHero={!!hero} />
      </div>
      </div>

      <BlockSheet dayKeyStr={key} blockId={edit} onClose={() => setEdit(null)} />
      {gate}

      <Sheet open={confirmCopy} onClose={() => setConfirmCopy(false)} title="Yarının planı zaten var">
        <p className="muted">Bugünün bloklarıyla değiştirilsin mi? Yarına ait kayıtlar (başlama, kesinti) varsa silinir.</p>
        <div className="row-btns">
          <Glass variant="ghost" onClick={() => setConfirmCopy(false)}>Vazgeç</Glass>
          <Glass variant="tint" tint="c1" onClick={doCopy}>Değiştir</Glass>
        </div>
      </Sheet>

      <Sheet open={alarms} onClose={() => setAlarms(false)} title="Alarmları kur">
        <p className="muted">
          Uygulama kapalıyken telefonu çaldıramaz. Saat uygulamasında bu alarmları bir kez kur, her gün tekrarlasın.
        </p>
        <ul className="alarm-list">
          {blocks.map((b) => (
            <li key={b.id}>
              <span className="mono big">{b.start}</span>
              <span>{b.title}</span>
            </li>
          ))}
          <li>
            <span className="mono big">{st.settings.bedtime}</span>
            <span>Yatış hedefi · günü kapat</span>
          </li>
        </ul>
        <Glass className="wide" onClick={() => setAlarms(false)}>Tamam</Glass>
      </Sheet>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Morning({ day, dayKeyStr }) {
  const setTop1 = (v) => update((d) => { d.days[dayKeyStr].top1 = v; });
  if (!day.wake) {
    return (
      <Card className="morning">
        <div className="morning-row">
          <div>
            <p className="hero-label">Günaydın</p>
            <p className="muted small">Kalktığın an bas. Saat kaydedilir.</p>
          </div>
          <Glass variant="tint" tint="c2" onClick={() => update((d) => { d.days[dayKeyStr].wake = Date.now(); })}>
            Kalktım
          </Glass>
        </div>
        <Top1 value={day.top1} onChange={setTop1} />
      </Card>
    );
  }
  return (
    <Card className="morning compact">
      <div className="morning-row">
        <span className="muted small">Kalkış</span>
        <input
          className="time-inline"
          type="time"
          value={fmtClock(day.wake)}
          aria-label="Kalkış saati"
          onChange={(e) => e.target.value && update((d) => { d.days[dayKeyStr].wake = hmToTs(dayKeyStr, e.target.value); })}
        />
      </div>
      <Top1 value={day.top1} onChange={setTop1} />
    </Card>
  );
}

function Top1({ value, onChange }) {
  return (
    <label className="top1">
      <span className="eyebrow">Bugünün 1 numaralı işi</span>
      <input value={value} placeholder="ör. ilk taslağı bitir" onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Hero({ b, k, now, sess, busy, onStart, onOpen, onEdit }) {
  const s = blockStart(k, b);
  const e = blockEnd(k, b);
  const started = now >= s;
  let label;
  const other = sess && !isMine(sess);
  if (other) label = 'Başka cihazında sürüyor';
  else if (sess) label = sess.phase === 'away' ? 'Duraklatıldı' : sess.phase === 'review' ? 'Değerlendirme bekliyor' : 'Devam ediyor';
  else if (started) label = now - s < 60000 ? 'Şimdi' : `Şimdi · ${fmtDur(now - s)} geçti`;
  else label = `Sıradaki · ${fmtDur(s - now)} sonra`;

  return (
    <Card className="hero" style={{ '--c': pvar(b.project) }}>
      <div className="hero-glow" />
      <div className="hero-top">
        <span className="hero-label">{label}</span>
        <button className="link" onClick={onEdit}>Düzenle</button>
      </div>
      <h2 className="hero-title">{b.title || 'Adsız blok'}</h2>
      <div className="hero-meta">
        <span className="mono">{b.start}–{b.end}</span>
        <ProjectTag id={b.project} />
      </div>
      <p className={`done-def ${b.done ? '' : 'missing'}`}>
        <span>Bitti sayılır eğer</span>
        {b.done || 'Henüz yazılmadı. Başlamadan önce yazacaksın.'}
      </p>
      {sess ? (
        <>
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={() => { if (other) takeOver(); onOpen(); }}>
            {other ? 'Bu cihazda devam et' : sess.phase === 'focus' || sess.phase === 'warmup' ? `${fmtTimer(remaining(sess, now))} kaldı · Aç` : 'Aç'}
          </Glass>
          {other && (sess.phase === 'focus' || sess.phase === 'warmup') && (
            <p className="muted small center">{fmtTimer(remaining(sess, now))} kaldı · uyarılar o cihazda çalıyor</p>
          )}
        </>
      ) : (
        <>
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide start-btn" disabled={busy} onClick={onStart}>
            {started ? 'Başla' : 'Erken başla'}
          </Glass>
          {started && <p className="muted small center">Plan {b.start} · şu an {fmtDelta(now - s)}</p>}
          {!started && <p className="muted small center">{fmtDur(e - s)} odak</p>}
        </>
      )}
    </Card>
  );
}

function Row({ b, k, now, canStart, onStart, onEdit }) {
  const missed = b.status === 'planned' && blockEnd(k, b) <= now;
  let status = null;
  if (b.status === 'done') status = <span className={`status st-${b.result}`}>{RESULT[b.result] || 'Bitti'}</span>;
  else if (missed) status = <span className="status st-missed">Başlanmadı</span>;
  return (
    <div className={`row ${b.status === 'done' ? 'is-done' : ''}`}>
      <button className="row-main" onClick={onEdit}>
        <span className="row-dot" style={{ '--c': pvar(b.project) }} />
        <span className="row-time mono">{b.start}</span>
        <span className="row-title">{b.title || 'Adsız blok'}</span>
        {status}
      </button>
      {b.actualStart && (
        <p className="row-sub">
          Başladın {fmtClock(b.actualStart)} · {fmtDelta(b.actualStart - blockStart(k, b))}
          {b.status === 'done' && ` · ${fmtDur(b.focusMs)} odak`}
          {b.missing && ` · eksik: ${b.missing}`}
        </p>
      )}
      {missed && canStart && (
        <button className="link row-sub" onClick={onStart}>Yine de başla</button>
      )}
    </div>
  );
}

function Closing({ day, onEvening, now, hasHero }) {
  if (day.evening?.closedAt) {
    return (
      <Card className="closing done">
        <p className="muted small">
          Gün kapandı {fmtClock(day.evening.closedAt)} · yatış hedefi {day.evening.bedtime}
        </p>
        <button className="link" onClick={onEvening}>Düzenle</button>
      </Card>
    );
  }
  // Plan bittiyse kapanış butonu zaten üstteki kartta
  if (!hasHero) return null;
  const late = new Date(now).getHours() >= 21 || new Date(now).getHours() < 5;
  return (
    <div className="closing">
      <Glass variant={late ? 'tint' : 'ghost'} tint="c4" className="wide" onClick={onEvening}>
        <Icon name="moon" size={18} /> Günü kapat
      </Glass>
    </div>
  );
}

// Bugünün verimi: odak süresi / planlanan blok süresi
function DayEfficiency({ k, day, sess, now }) {
  const st = dayStats(k, day, sess, now);
  if (!st.plannedMs) return null;
  const pct = Math.round((st.efficiency || 0) * 100);
  return (
    <Card className="eff">
      <div className="eff-top">
        <span className="eyebrow">Bugünün verimi</span>
        <span className="eff-pct mono">%{pct}</span>
      </div>
      <div className="eff-track" role="img" aria-label={`Planlanan ${fmtDur(st.plannedMs)}, odak ${fmtDur(st.focus)}`}>
        <span className="eff-fill" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="muted small">
        {fmtDur(st.focus)} odak / {fmtDur(st.plannedMs)} planlı · {st.interruptions} kesinti
      </p>
    </Card>
  );
}
