import { useState } from 'react';
import { useStore, update, applyTemplate, copyPlanTo, emptyDay, uid } from '../lib/store.js';
import {
  dayKey, addDays, weekStart, fmtDate, fmtShortDate, fmtWeekday, fmtDur, fmtClock, keyToDate,
  monthOf, addMonths, monthDays, fmtMonth, blockDurationMs,
} from '../lib/time.js';
import { MAX_GOALS } from '../lib/constants.js';
import { allProjects, pvar } from '../lib/projects.js';
import { dayStats, useNow } from '../lib/stats.js';
import { go } from '../lib/router.js';
import { Glass, Card, Icon, ProjectTag, Chips } from '../components/ui.jsx';
import BlockSheet from './BlockSheet.jsx';

const VIEWS = [
  { id: 'gun', name: 'Gün' },
  { id: 'hafta', name: 'Hafta' },
  { id: 'ay', name: 'Ay' },
];
const RES = { yes: '✓', partial: '~', no: '✗' };

export default function Plan({ view = 'hafta', param }) {
  const now = useNow(60000);
  const today = dayKey(now);
  const v = VIEWS.some((x) => x.id === view) ? view : 'hafta';
  const switchTo = (id) => {
    if (id === 'gun') go(`/app/planla/gun/${today}`);
    if (id === 'hafta') go(`/app/planla/hafta/${weekStart(today)}`);
    if (id === 'ay') go(`/app/planla/ay/${monthOf(today)}`);
  };
  return (
    <div className="screen plan">
      <header className="top">
        <div>
          <p className="eyebrow">Planla</p>
          <h1 className="display">{v === 'gun' ? 'Gün' : v === 'hafta' ? 'Hafta' : 'Ay'}</h1>
        </div>
        <div className="seg seg-sm" role="tablist">
          {VIEWS.map((x) => (
            <button key={x.id} role="tab" aria-selected={v === x.id} className={`seg-btn ${v === x.id ? 'on' : ''}`} onClick={() => switchTo(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
      </header>
      {v === 'gun' && <DayPlan k={valid(param) ? param : today} today={today} />}
      {v === 'hafta' && <WeekPlan ws={valid(param) ? weekStart(param) : weekStart(today)} today={today} />}
      {v === 'ay' && <MonthPlan month={/^\d{4}-\d{2}$/.test(param || '') ? param : monthOf(today)} today={today} />}
    </div>
  );
}
const valid = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k || '');

function Nav({ label, onPrev, onNext, onToday, sub }) {
  return (
    <div className="pnav">
      <button className="icon-btn" aria-label="Önceki" onClick={onPrev}><Icon name="left" /></button>
      <div className="pnav-label">
        <span>{label}</span>
        {sub && <span className="muted small">{sub}</span>}
      </div>
      <button className="icon-btn" aria-label="Sonraki" onClick={onNext}><Icon name="right" /></button>
      {onToday && <button className="link" onClick={onToday}>Bugün</button>}
    </div>
  );
}

// ---------- GÜN ----------
function DayPlan({ k, today }) {
  const st = useStore();
  const [edit, setEdit] = useState(null);
  const day = st.days[k];
  const prevKey = addDays(k, -1);
  const isPast = k < today;
  const s = day ? dayStats(k, day, st.session) : null;
  const plannedMs = day ? day.blocks.reduce((a, b) => a + blockDurationMs(b), 0) : 0;

  return (
    <>
      <Nav
        label={fmtDate(k)}
        sub={k === today ? 'bugün' : k === addDays(today, 1) ? 'yarın' : null}
        onPrev={() => go(`/app/planla/gun/${prevKey}`)}
        onNext={() => go(`/app/planla/gun/${addDays(k, 1)}`)}
        onToday={k !== today ? () => go(`/app/planla/gun/${today}`) : null}
      />
      {!day ? (
        <Card className="empty-day">
          <p className="hero-label">Bu gün için plan yok</p>
          <div className="row-btns wrap">
            <Glass variant="tint" tint="c1" size="sm" onClick={() => update((d) => applyTemplate(d, k))}>Varsayılan planı uygula</Glass>
            {st.days[prevKey] && (
              <Glass size="sm" onClick={() => update((d) => copyPlanTo(d, prevKey, k))}>Önceki günü kopyala</Glass>
            )}
            <Glass size="sm" onClick={() => update((d) => { d.days[k] = emptyDay(); })}>Boş başla</Glass>
          </div>
        </Card>
      ) : (
        <div className="cols">
          <div className="col-a">
            <Card>
              <label className="top1">
                <span className="eyebrow">Günün 1 numaralı işi</span>
                <input value={day.top1} placeholder="ör. ilk taslağı bitir" onChange={(e) => update((d) => { d.days[k].top1 = e.target.value; })} />
              </label>
            </Card>
            <section className="list">
              {day.blocks.length === 0 && <p className="muted small pad">Blok yok.</p>}
              {day.blocks.map((b) => (
                <button key={b.id} className="prow" onClick={() => setEdit(b.id)}>
                  <span className="row-dot" style={{ '--c': pvar(b.project) }} />
                  <span className="mono muted">{b.start}–{b.end}</span>
                  <span className="prow-main">
                    <span className="prow-title">{b.title || 'Adsız blok'}</span>
                    <span className={`muted small ${b.done ? '' : 'warn-text'}`}>{b.done ? `Bitti: ${b.done}` : 'Bitti tanımı yok'}</span>
                  </span>
                  {b.result && <span className={`status st-${b.result}`}>{RES[b.result]}</span>}
                </button>
              ))}
            </section>
            <div className="actions">
              <Glass size="sm" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Blok ekle</Glass>
              <Glass size="sm" onClick={() => { update((d) => copyPlanTo(d, k, addDays(k, 1))); }}>
                <Icon name="copy" size={18} /> Ertesi güne kopyala
              </Glass>
            </div>
          </div>
          <div className="col-b">
            <Card>
              <p className="field-label">Özet</p>
              <dl className="facts">
                <div><dt>Planlı</dt><dd className="mono">{fmtDur(plannedMs)}</dd></div>
                <div><dt>Odak</dt><dd className="mono">{s && s.focus ? fmtDur(s.focus) : '–'}</dd></div>
                <div><dt>Verim</dt><dd className="mono">{s && s.efficiency != null && (isPast || k === today) ? `%${Math.round(s.efficiency * 100)}` : '–'}</dd></div>
                <div><dt>Kalkış</dt><dd className="mono">{fmtClock(day.wake)}</dd></div>
                <div><dt>Kesinti</dt><dd className="mono">{s ? s.interruptions : '–'}</dd></div>
                <div><dt>Bloklar</dt><dd className="mono">{day.blocks.length}</dd></div>
              </dl>
              {day.evening?.tomorrow && <p className="muted small">Akşam notu · yarının önceliği: {day.evening.tomorrow}</p>}
            </Card>
          </div>
        </div>
      )}
      <BlockSheet dayKeyStr={k} blockId={edit} onClose={() => setEdit(null)} />
    </>
  );
}

// ---------- HEDEFLER (hafta / ay) ----------
function Goals({ planKey, title }) {
  const st = useStore();
  const goals = st.plans[planKey]?.goals || [];
  const [text, setText] = useState('');
  const [project, setProject] = useState(null);
  const projects = allProjects(st).filter((p) => p.id !== 'diger');
  const mut = (fn) =>
    update((d) => {
      d.plans[planKey] ||= { goals: [] };
      fn(d.plans[planKey].goals);
    });
  const add = () => {
    const t = text.trim();
    if (!t || goals.length >= MAX_GOALS) return;
    mut((g) => g.push({ id: uid(), text: t, done: false, project }));
    setText('');
  };
  return (
    <Card className="goals">
      <p className="field-label">{title}</p>
      {goals.length === 0 && <p className="muted small">En fazla {MAX_GOALS} hedef. Az ve net.</p>}
      <ul className="goal-list">
        {goals.map((g, i) => (
          <li key={g.id} className={g.done ? 'done' : ''}>
            <button className={`check ${g.done ? 'on' : ''}`} aria-label={g.done ? 'Yapılmadı işaretle' : 'Yapıldı işaretle'}
              onClick={() => mut((list) => { list[i].done = !list[i].done; })}>
              {g.done && <Icon name="check" size={14} stroke={2.4} />}
            </button>
            <span className="goal-text">{g.text}</span>
            {g.project && <ProjectTag id={g.project} />}
            <button className="icon-btn sm ghosty" aria-label="Sil" onClick={() => mut((list) => { list.splice(i, 1); })}>
              <Icon name="close" size={14} />
            </button>
          </li>
        ))}
      </ul>
      {goals.length < MAX_GOALS && (
        <>
          <div className="row-btns">
            <input className="inline-input" value={text} placeholder="Yeni hedef" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <Glass size="sm" disabled={!text.trim()} onClick={add}><Icon name="plus" size={16} /></Glass>
          </div>
          {text.trim() && projects.length > 0 && (
            <Chips
              options={[{ id: 'none', name: 'Projesiz', color: 'diger' }, ...projects]}
              value={project || 'none'}
              onChange={(v) => setProject(v === 'none' ? null : v)}
              colorKey
            />
          )}
        </>
      )}
    </Card>
  );
}

// ---------- HAFTA ----------
function WeekPlan({ ws, today }) {
  const st = useStore();
  const keys = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const emptyFuture = keys.filter((k) => k >= today && !st.days[k]);
  return (
    <>
      <Nav
        label={`${fmtShortDate(ws)} – ${fmtShortDate(addDays(ws, 6))}`}
        sub={ws === weekStart(today) ? 'bu hafta' : null}
        onPrev={() => go(`/app/planla/hafta/${addDays(ws, -7)}`)}
        onNext={() => go(`/app/planla/hafta/${addDays(ws, 7)}`)}
        onToday={ws !== weekStart(today) ? () => go(`/app/planla/hafta/${weekStart(today)}`) : null}
      />
      <Goals planKey={`w:${ws}`} title="Bu haftanın hedefleri" />
      {emptyFuture.length > 0 && (
        <Glass size="sm" onClick={() => update((d) => emptyFuture.forEach((k) => applyTemplate(d, k)))}>
          Boş {emptyFuture.length} günü varsayılan planla doldur
        </Glass>
      )}
      <div className="week">
        {keys.map((k) => {
          const day = st.days[k];
          const s = day ? dayStats(k, day, st.session) : null;
          return (
            <button key={k} className={`wday ${k === today ? 'today' : ''} ${k < today ? 'past' : ''}`} onClick={() => go(`/app/planla/gun/${k}`)}>
              <span className="wday-head">
                <span className="wday-name">{fmtWeekday(k)}</span>
                <span className="mono muted small">{keyToDate(k).getDate()}</span>
              </span>
              {day ? (
                <span className="wday-blocks">
                  {day.blocks.map((b) => (
                    <span key={b.id} className="wblock" style={{ '--c': pvar(b.project) }}>
                      <span className="mono">{b.start}</span> <span className="ellipsis">{b.title}</span>
                      {b.result && <span className={`st-${b.result}`}> {RES[b.result]}</span>}
                    </span>
                  ))}
                  {day.blocks.length === 0 && <span className="muted small">boş gün</span>}
                </span>
              ) : (
                <span className="muted small wday-empty">+ planla</span>
              )}
              {s && s.focus > 0 && (
                <span className="wday-foot mono small">
                  {fmtDur(s.focus)}{s.efficiency != null ? ` · %${Math.round(s.efficiency * 100)}` : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ---------- AY ----------
function MonthPlan({ month, today }) {
  const st = useStore();
  const days = monthDays(month);
  const lead = (keyToDate(days[0]).getDay() + 6) % 7;
  const stats = days.map((k) => ({ k, s: st.days[k] ? dayStats(k, st.days[k], st.session) : null }));
  const maxFocus = Math.max(...stats.map((x) => x.s?.focus || 0), 60 * 60e3);
  const total = stats.reduce((a, x) => a + (x.s?.focus || 0), 0);
  const active = stats.filter((x) => x.s?.focus).length;
  const thisMonth = monthOf(today);
  return (
    <>
      <Nav
        label={fmtMonth(month)}
        sub={`${fmtDur(total)} odak · ${active} gün`}
        onPrev={() => go(`/app/planla/ay/${addMonths(month, -1)}`)}
        onNext={() => go(`/app/planla/ay/${addMonths(month, 1)}`)}
        onToday={month !== thisMonth ? () => go(`/app/planla/ay/${thisMonth}`) : null}
      />
      <div className="cols">
        <div className="col-a">
          <Card className="month">
            <div className="cal">
              {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => (
                <span key={d} className="cal-h">{d}</span>
              ))}
              {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
              {stats.map(({ k, s }) => {
                const f = s?.focus || 0;
                const heat = f ? 0.12 + 0.78 * (f / maxFocus) : 0;
                const day = st.days[k];
                return (
                  <button
                    key={k}
                    className={`cal-d ${k === today ? 'today' : ''} ${day ? 'has' : ''} ${heat > 0.45 ? 'hot' : ''}`}
                    style={{ '--heat': heat }}
                    onClick={() => go(`/app/planla/gun/${k}`)}
                    title={`${fmtDate(k)}${f ? ` · ${fmtDur(f)} odak` : ''}`}
                  >
                    <span className="cal-n">{keyToDate(k).getDate()}</span>
                    {day && (
                      <span className="cal-dots">
                        {day.blocks.slice(0, 4).map((b) => (
                          <i key={b.id} className={b.result ? `r-${b.result}` : ''} style={{ '--c': pvar(b.project) }} />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="muted small">Kutu koyulaştıkça o gün daha çok odak. Noktalar planlanan bloklar.</p>
          </Card>
        </div>
        <div className="col-b">
          <Goals planKey={`m:${month}`} title="Bu ayın hedefleri" />
        </div>
      </div>
    </>
  );
}
