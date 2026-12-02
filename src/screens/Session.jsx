import { useState } from 'react';
import { useStore } from '../lib/store.js';
import { REASONS, reasonName, WARMUP_MS, RESEARCH_MS } from '../lib/constants.js';
import { projectById, pvar, colorOf } from '../lib/projects.js';
import { fmtTimer, fmtClock, fmtDelta, fmtDur, blockStart } from '../lib/time.js';
import { useNow } from '../lib/stats.js';
import * as E from '../lib/engine.js';
import { Glass, Ring, Icon, Field } from '../components/ui.jsx';

export default function Session({ onMinimize }) {
  const st = useStore();
  const now = useNow(1000);
  const s = st.session;
  const [reasonFor, setReasonFor] = useState(null); // 'button' | 'check'
  const [confirmEnd, setConfirmEnd] = useState(false);
  if (!s) return null;
  const b = st.days[s.key]?.blocks.find((x) => x.id === s.blockId);
  if (!b) return null;
  const p = projectById(b.project);
  const delay = b.actualStart - blockStart(s.key, b);

  const pickReason = (id) => {
    if (reasonFor === 'check') E.answerCheck('no', id);
    else E.goAway(id);
    setReasonFor(null);
  };

  let body;
  if (s.phase === 'warmup') {
    const left = WARMUP_MS - (now - s.phaseStart);
    body = (
      <>
        <p className="eyebrow">İlk 5 dakika</p>
        <Ring progress={1 - left / WARMUP_MS} size={240}>
          <span className="timer">{fmtTimer(left)}</span>
        </Ring>
        <p className="lead">Sadece dosyayı aç ve 5 dakika çalış.</p>
        <DoneDef b={b} />
        <button className="link" onClick={E.warmupContinue}>Zaten içindeyim, bloğa geç</button>
      </>
    );
  } else if (s.phase === 'focus') {
    const left = E.remaining(s, now);
    const r = s.research;
    body = (
      <>
        <p className="eyebrow">Odak</p>
        <Ring progress={E.elapsed(s, now) / s.targetMs} size={272}>
          <span className="timer">{fmtTimer(left)}</span>
          <span className="muted small">kaldı</span>
        </Ring>
        <DoneDef b={b} />
        {r ? (
          <div className="research-bar">
            <div>
              <p className="eyebrow">Araştırma</p>
              <span className="mono big">{fmtTimer(RESEARCH_MS - (now - r.start))}</span>
            </div>
            <Glass size="sm" onClick={E.endResearch}>Seçtim</Glass>
          </div>
        ) : null}
        <div className="session-btns">
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={() => setReasonFor('button')}>
            Dağıldım
          </Glass>
          {!r && (
            <Glass className="wide" onClick={E.startResearch}>
              Font / referans arıyorum · 15 dk
            </Glass>
          )}
        </div>
      </>
    );
  } else if (s.phase === 'away') {
    body = (
      <>
        <p className="eyebrow">Duraklatıldı · {reasonName(s.awayReason)}</p>
        <Ring progress={0} size={240}>
          <span className="timer">{fmtTimer(now - s.phaseStart)}</span>
          <span className="muted small">uzaktasın</span>
        </Ring>
        <p className="lead">Döndüğünde tek dokunuş.</p>
        <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={E.comeBack}>
          Geri döndüm
        </Glass>
        <p className="muted small center">Kalan odak: {fmtTimer(E.remaining(s, now))}</p>
      </>
    );
  } else if (s.phase === 'review') {
    body = <Review b={b} />;
  }

  return (
    <div className="session" style={{ '--c': pvar(b.project) }}>
      <div className="session-glow" />
      <header className="session-top">
        <div>
          <p className="session-title">{b.title}</p>
          <p className="muted small">
            {p.name} · başladın {fmtClock(b.actualStart)} ({fmtDelta(delay)}) · {b.interruptions.length} kesinti
          </p>
        </div>
        <button className="icon-btn" onClick={onMinimize} aria-label="Küçült">
          <Icon name="down" />
        </button>
      </header>

      <main className="session-body">{body}</main>

      {(s.phase === 'focus' || s.phase === 'warmup' || s.phase === 'away') && (
        <footer className="session-foot">
          {confirmEnd ? (
            <div className="row-btns">
              <Glass variant="ghost" size="sm" onClick={() => setConfirmEnd(false)}>Vazgeç</Glass>
              <Glass size="sm" onClick={() => { setConfirmEnd(false); E.toReview(); }}>Evet, bloğu bitir</Glass>
            </div>
          ) : (
            <button className="link" onClick={() => setConfirmEnd(true)}>Bloğu şimdi bitir</button>
          )}
        </footer>
      )}

      {/* 5 dakika doldu */}
      {s.phase === 'warmup' && s.warmAsk && (
        <Overlay>
          <p className="eyebrow">5 dakika oldu</p>
          <h2 className="display">Devam mı?</h2>
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={E.warmupContinue}>
            Devam
          </Glass>
          <Glass variant="ghost" className="wide" onClick={E.toReview}>Bırak</Glass>
        </Overlay>
      )}

      {/* Kontrol sorusu */}
      {s.pendingCheck && !reasonFor && (
        <Overlay>
          <p className="eyebrow">Kontrol · {fmtClock(s.pendingCheck.at)}</p>
          <h2 className="display">Şu an çalışıyor musun?</h2>
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={() => E.answerCheck('yes')}>
            Evet
          </Glass>
          <Glass className="wide" onClick={() => setReasonFor('check')}>Hayır, dağıldım</Glass>
          <Glass variant="ghost" className="wide" onClick={() => E.answerCheck('break')}>Molanın içindeyim</Glass>
        </Overlay>
      )}

      {/* Araştırma süresi doldu */}
      {s.phase === 'focus' && s.research?.alerted && (
        <Overlay>
          <p className="eyebrow">15 dakika doldu</p>
          <h2 className="display">Seç ve geç.</h2>
          <p className="muted center">Elindeki seçeneklerden birini seç. Mükemmeli sonra.</p>
          <Glass variant="tint" tint={colorOf(b.project)} size="xl" className="wide" onClick={E.endResearch}>
            Seçtim, devam
          </Glass>
        </Overlay>
      )}

      {/* Sebep seçimi */}
      {reasonFor && (
        <Overlay>
          <p className="eyebrow">Ne oldu?</p>
          <div className="reasons">
            {REASONS.map((r) => (
              <Glass key={r.id} className="wide" onClick={() => pickReason(r.id)}>{r.name}</Glass>
            ))}
          </div>
          <button className="link" onClick={() => setReasonFor(null)}>Vazgeç</button>
        </Overlay>
      )}
    </div>
  );
}

function DoneDef({ b }) {
  return (
    <p className="done-def">
      <span>Bitti sayılır eğer</span>
      {b.done}
    </p>
  );
}

function Overlay({ children }) {
  return (
    <div className="overlay" role="alertdialog" aria-modal="true">
      <div className="overlay-card">{children}</div>
    </div>
  );
}

function Review({ b }) {
  const [res, setRes] = useState(null);
  const [note, setNote] = useState('');
  const checksYes = b.checkins.filter((c) => c.answer === 'yes').length;
  return (
    <div className="review">
      <p className="eyebrow">Blok bitti</p>
      <h2 className="display">Bitti tanımına ulaştın mı?</h2>
      <DoneDef b={b} />
      <div className="mini-stats">
        <div><span className="mono big">{fmtDur(b.focusMs)}</span><span className="muted small">odak</span></div>
        <div><span className="mono big">{b.interruptions.length}</span><span className="muted small">kesinti</span></div>
        <div><span className="mono big">{checksYes}/{b.checkins.length}</span><span className="muted small">kontrol "evet"</span></div>
      </div>
      <div className="seg">
        {[
          ['yes', 'Evet'],
          ['partial', 'Kısmen'],
          ['no', 'Hayır'],
        ].map(([id, name]) => (
          <button key={id} className={`seg-btn ${res === id ? 'on' : ''}`} onClick={() => setRes(id)}>
            {name}
          </button>
        ))}
      </div>
      {res && res !== 'yes' && (
        <Field label="Ne eksik kaldı?">
          <input autoFocus value={note} placeholder="tek satır" onChange={(e) => setNote(e.target.value)} />
        </Field>
      )}
      <Glass
        variant="tint"
        tint={colorOf(b.project)}
        size="lg"
        className="wide"
        disabled={!res || (res !== 'yes' && !note.trim())}
        onClick={() => E.submitReview(res, note.trim())}
      >
        Kaydet
      </Glass>
    </div>
  );
}
