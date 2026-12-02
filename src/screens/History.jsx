import { useState } from 'react';
import { useStore } from '../lib/store.js';
import { REASONS, reasonName } from '../lib/constants.js';
import { allProjects, projectById, pvar } from '../lib/projects.js';
import { dayKey, addDays, weekStart, fmtWeekday, fmtShortDate, fmtDate, fmtClock, fmtDur, fmtDelta, minuteOfDay, fmtMinute } from '../lib/time.js';
import { dayStats, useNow } from '../lib/stats.js';
import { Card, Icon } from '../components/ui.jsx';

const RES = { yes: 'Bitti', partial: 'Kısmen', no: 'Bitmedi' };

export default function History() {
  const st = useStore();
  const now = useNow(30000);
  const [offset, setOffset] = useState(0);
  const today = dayKey(now);
  const ws = addDays(weekStart(today), offset * 7);
  const keys = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  // Henüz gelmemiş günler geçmişe sayılmaz
  const stats = keys.map((k) => ({ k, s: st.days[k] && k <= today ? dayStats(k, st.days[k], st.session, now) : null }));
  const withData = stats.filter((x) => x.s);

  const total = withData.reduce((a, { s }) => a + s.focus, 0);
  const res = withData.reduce((a, { s }) => ({ yes: a.yes + s.results.yes, partial: a.partial + s.results.partial, no: a.no + s.results.no }), { yes: 0, partial: 0, no: 0 });
  const interruptions = withData.reduce((a, { s }) => a + s.interruptions, 0);
  const firsts = withData.filter(({ s }) => s.firstStart).map(({ s }) => minuteOfDay(s.firstStart));
  const avgFirst = firsts.length ? firsts.reduce((a, b) => a + b, 0) / firsts.length : null;

  const projects = allProjects(st);
  const byProject = Object.fromEntries(projects.map((p) => [p.id, 0]));
  const byReason = Object.fromEntries(REASONS.map((r) => [r.id, 0]));
  for (const { s } of withData) {
    for (const p in s.byProject) byProject[p in byProject ? p : 'diger'] += s.byProject[p];
    for (const r in s.byReason) byReason[r] += s.byReason[r];
  }

  return (
    <div className="screen history">
      <header className="top">
        <div>
          <p className="eyebrow">Geçmiş</p>
          <h1 className="display">{offset === 0 ? 'Bu hafta' : `${fmtShortDate(ws)} – ${fmtShortDate(addDays(ws, 6))}`}</h1>
        </div>
        <div className="week-nav">
          <button className="icon-btn" aria-label="Önceki hafta" onClick={() => setOffset(offset - 1)}>
            <span style={{ transform: 'rotate(90deg)', display: 'inline-flex' }}><Icon name="down" /></span>
          </button>
          <button className="icon-btn" aria-label="Sonraki hafta" disabled={offset >= 0} onClick={() => setOffset(offset + 1)}>
            <span style={{ transform: 'rotate(-90deg)', display: 'inline-flex' }}><Icon name="down" /></span>
          </button>
        </div>
      </header>

      <div className="tiles">
        <Tile value={fmtDur(total)} label="toplam odak" />
        <Tile value={`${res.yes} · ${res.partial} · ${res.no}`} label="bitti · kısmen · bitmedi" />
        <Tile value={interruptions} label="kesinti" />
        <Tile value={avgFirst != null ? fmtMinute(avgFirst) : '–'} label="ort. ilk başlangıç" />
      </div>

      <div className="hist-grid">
      <Card className="span-2">
        <h3 className="chart-title">Günlük verim</h3>
        <EfficiencyChart stats={stats} today={today} />
      </Card>

      <Card>
        <h3 className="chart-title">Öncelik sırası ve gerçek süre</h3>
        <PriorityChart projects={projects} byProject={byProject} total={total} />
      </Card>

      <Card>
        <h3 className="chart-title">Kalkış → ilk gerçek iş</h3>
        <StartChart stats={stats} />
      </Card>

      <Card>
        <h3 className="chart-title">Kesinti sebepleri</h3>
        <ReasonChart byReason={byReason} />
      </Card>
      </div>

      <h3 className="section-title">Günler</h3>
      {withData.length === 0 && <p className="muted">Bu hafta kayıt yok.</p>}
      {[...withData].reverse().map(({ k, s }) => (
        <DayCard key={k} k={k} s={s} day={st.days[k]} isToday={k === today} />
      ))}
    </div>
  );
}

function Tile({ value, label }) {
  return (
    <div className="tile">
      <span className="tile-value">{value}</span>
      <span className="tile-label">{label}</span>
    </div>
  );
}

// En önemli içgörü: öncelik sırası ile zamanın gerçekte nereye gittiği
function PriorityChart({ projects, byProject, total }) {
  const max = Math.max(...Object.values(byProject), 1);
  const ranked = projects.map((p, i) => ({ ...p, rank: i + 1, ms: byProject[p.id] || 0 }));
  const top = [...ranked].sort((a, b) => b.ms - a.ms)[0];
  const pct = (ms) => (total ? Math.round((ms / total) * 100) : 0);
  let insight;
  if (!total) insight = 'Bu hafta odak kaydı yok.';
  else if (top.rank === 1 && top.id !== 'diger') insight = `En çok süre 1. önceliğe gitti: ${top.name}, %${pct(top.ms)}.`;
  else
    insight = `En çok süre: ${top.name}${top.id === 'diger' ? '' : ` (${top.rank}. öncelik)`}, %${pct(top.ms)}. 1. öncelik ${ranked[0].name}: %${pct(ranked[0].ms)}.`;
  return (
    <>
      <p className="insight">{insight}</p>
      <div className="hbars">
        {ranked.map((p) => (
          <div className="hbar" key={p.id} title={`${p.rank}. ${p.name}: ${fmtDur(p.ms)} (%${pct(p.ms)})`}>
            <span className="hbar-label"><b className="mono">{p.rank}</b> {p.name}</span>
            <span className="hbar-track">
              <span className="hbar-fill" style={{ width: `${(p.ms / max) * 100}%`, background: `var(--p-${p.color})` }} />
            </span>
            <span className="hbar-val mono">{p.ms ? `${fmtDur(p.ms)} · %${pct(p.ms)}` : '–'}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// Her gün: planlanan blok süresi (açık iz) ve gerçek odak süresi (dolu çubuk). Verim = odak / plan.
function EfficiencyChart({ stats, today }) {
  const [sel, setSel] = useState(null);
  const rows = stats.map(({ k, s }) => ({ k, plan: s?.plannedMs || 0, focus: s?.focus || 0, eff: s?.efficiency ?? null }));
  const max = Math.max(...rows.map((r) => Math.max(r.plan, r.focus)), 60 * 60e3);
  const withPlan = rows.filter((r) => r.plan);
  const avg = withPlan.length ? withPlan.reduce((a, r) => a + Math.min(r.focus / r.plan, 1.5), 0) / withPlan.length : null;
  const s = sel != null ? rows[sel] : null;
  return (
    <>
      <div className="legend">
        <span><i className="lg-plan" /> planlanan</span>
        <span><i className="lg-focus" /> odak</span>
        {avg != null && <span className="muted">haftalık ortalama %{Math.round(avg * 100)}</span>}
      </div>
      <div className="effbars" role="img" aria-label="Günlük verim: planlanan ve gerçek odak süresi">
        {rows.map((r, i) => (
          <button
            key={r.k}
            className={`effbar ${sel === i ? 'on' : ''} ${r.k === today ? 'today' : ''}`}
            onClick={() => setSel(sel === i ? null : i)}
            title={`${fmtDate(r.k)}: ${fmtDur(r.focus)} odak / ${fmtDur(r.plan)} plan`}
          >
            <span className="effbar-pct mono">{r.eff != null ? `%${Math.round(r.eff * 100)}` : '–'}</span>
            <span className="effbar-plot">
              <span className="effbar-plan" style={{ height: `${(r.plan / max) * 100}%` }} />
              <span className="effbar-focus" style={{ height: `${(r.focus / max) * 100}%` }} />
            </span>
            <span className="effbar-day">{fmtWeekday(r.k)}</span>
          </button>
        ))}
      </div>
      <p className="muted small chart-note">
        {s
          ? `${fmtDate(s.k)} · ${fmtDur(s.focus)} odak / ${fmtDur(s.plan)} plan${s.eff != null ? ` · verim %${Math.round(s.eff * 100)}` : ''}`
          : 'Verim = odak süresi ÷ planlanan blok süresi. Bir güne dokun.'}
      </p>
    </>
  );
}

function StartChart({ stats }) {
  const [sel, setSel] = useState(null);
  const pts = stats.map(({ k, s }) => ({
    k,
    wake: s?.wake ? minuteOfDay(s.wake) : null,
    first: s?.firstStart ? minuteOfDay(s.firstStart) : null,
  }));
  const vals = pts.flatMap((p) => [p.wake, p.first]).filter((v) => v != null);
  let lo = vals.length ? Math.floor(Math.min(...vals) / 120) * 120 : 8 * 60;
  let hi = vals.length ? Math.ceil(Math.max(...vals) / 120) * 120 : 18 * 60;
  if (hi - lo < 360) hi = lo + 360;
  const W = 340, rowH = 30, top = 22, L = 52, R = 286;
  const H = top + rowH * 7 + 6;
  const x = (m) => L + ((m - lo) / (hi - lo)) * (R - L);
  const ticks = [];
  for (let t = lo; t <= hi; t += hi - lo > 720 ? 240 : 120) ticks.push(t);
  const selected = sel != null ? pts[sel] : null;

  return (
    <>
      <div className="legend">
        <span><i className="lg-wake" /> kalkış</span>
        <span><i className="lg-first" /> ilk blok başlangıcı</span>
      </div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kalkıştan ilk işe geçen süre, gün gün">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} className="grid" />
            <text x={x(t)} y={12} className="axis" textAnchor="middle">{fmtMinute(t)}</text>
          </g>
        ))}
        {pts.map((p, i) => {
          const y = top + i * rowH + rowH / 2;
          const gap = p.wake != null && p.first != null ? p.first - p.wake : null;
          return (
            <g key={p.k} className={`srow ${sel === i ? 'on' : ''}`} onClick={() => setSel(sel === i ? null : i)}>
              <rect x={0} y={y - rowH / 2} width={W} height={rowH} className="hit" />
              <text x={0} y={y + 4} className="axis-day">{fmtWeekday(p.k)}</text>
              {p.wake != null && p.first != null && <line x1={x(p.wake)} x2={x(p.first)} y1={y} y2={y} className="gapline" />}
              {p.wake != null && <circle cx={x(p.wake)} cy={y} r={4.5} className="dot-wake" />}
              {p.first != null && <circle cx={x(p.first)} cy={y} r={5} className="dot-first" />}
              <text x={W} y={y + 4} className="axis-val" textAnchor="end">
                {gap != null ? fmtDur(gap * 60000) : p.first != null ? fmtMinute(p.first) : '–'}
              </text>
              <title>
                {`${fmtDate(p.k)}: kalkış ${p.wake != null ? fmtMinute(p.wake) : '–'}, ilk blok ${p.first != null ? fmtMinute(p.first) : '–'}`}
              </title>
            </g>
          );
        })}
      </svg>
      <p className="muted small chart-note">
        {selected
          ? `${fmtDate(selected.k)} · kalkış ${selected.wake != null ? fmtMinute(selected.wake) : '–'} · ilk blok ${selected.first != null ? fmtMinute(selected.first) : '–'}`
          : 'Sağdaki sayı: kalkıştan ilk bloğa geçen süre. Bir güne dokun.'}
      </p>
    </>
  );
}

function ReasonChart({ byReason }) {
  const max = Math.max(...Object.values(byReason), 1);
  const total = Object.values(byReason).reduce((a, b) => a + b, 0);
  if (!total) return <p className="muted small">Kesinti kaydı yok.</p>;
  return (
    <div className="hbars">
      {REASONS.map((r) => (
        <div className="hbar" key={r.id}>
          <span className="hbar-label">{r.name}</span>
          <span className="hbar-track">
            <span className="hbar-fill neutral" style={{ width: `${(byReason[r.id] / max) * 100}%` }} />
          </span>
          <span className="hbar-val mono">{byReason[r.id]}</span>
        </div>
      ))}
    </div>
  );
}

function DayCard({ k, s, day, isToday }) {
  const [open, setOpen] = useState(isToday);
  const reasons = Object.entries(s.byReason).filter(([, n]) => n > 0).map(([r, n]) => `${reasonName(r)} ${n}`).join(' · ');
  const checks = s.checks.yes + s.checks.no + s.checks.break;
  return (
    <Card className="daycard">
      <button className="daycard-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <span className="daycard-date">{isToday ? 'Bugün' : fmtDate(k)}</span>
          {day.top1 && <span className="muted small"> · 1 numara: {day.top1}</span>}
        </span>
        <span style={{ transform: open ? 'rotate(180deg)' : 'none', display: 'inline-flex', transition: 'transform .3s' }}>
          <Icon name="down" size={18} />
        </span>
      </button>
      <dl className="facts">
        <div><dt>Kalkış</dt><dd className="mono">{fmtClock(s.wake)}</dd></div>
        <div><dt>İlk blok</dt><dd className="mono">{fmtClock(s.firstStart)}</dd></div>
        <div><dt>Odak</dt><dd className="mono">{fmtDur(s.focus)}</dd></div>
        <div><dt>Bloklar</dt><dd className="mono">{s.results.yes}✓ {s.results.partial}~ {s.results.no}✗ / {s.planned}</dd></div>
        <div><dt>Kesinti</dt><dd className="mono">{s.interruptions}</dd></div>
        <div><dt>Kontrol</dt><dd className="mono">{checks ? `${s.checks.yes}/${checks} evet` : '–'}</dd></div>
      </dl>
      {s.firstDelay != null && <p className="muted small">İlk blok plana göre {fmtDelta(s.firstDelay)} başladı.</p>}
      {reasons && <p className="muted small">Sebepler: {reasons}{s.awayMs > 60000 ? ` · toplam ${fmtDur(s.awayMs)} uzakta` : ''}</p>}
      {s.research > 0 && <p className="muted small">Araştırma: {s.research} kez{s.researchOver ? `, ${s.researchOver} kez 15 dk'yı aştı` : ''}</p>}
      {open && (
        <div className="daycard-body">
          {day.blocks.map((b) => (
            <div className="hist-block" key={b.id}>
              <span className="row-dot" style={{ '--c': pvar(b.project) }} />
              <div>
                <p>
                  <span className="mono">{b.start}–{b.end}</span> {b.title}{' '}
                  <span className={`status st-${b.result || 'none'}`}>{b.result ? RES[b.result] : b.actualStart ? 'Sürüyor' : 'Başlanmadı'}</span>
                </p>
                <p className="muted small">
                  {projectById(b.project).name}
                  {b.actualStart && ` · başladı ${fmtClock(b.actualStart)}`}
                  {b.focusMs > 0 && ` · ${fmtDur(b.focusMs)} odak`}
                  {b.interruptions.length > 0 && ` · ${b.interruptions.length} kesinti`}
                </p>
                {b.done && <p className="muted small">Bitti tanımı: {b.done}</p>}
                {b.missing && <p className="small">Eksik: {b.missing}</p>}
              </div>
            </div>
          ))}
          {s.evening && (
            <div className="hist-evening">
              <p className="small">
                Kapanış <span className="mono">{fmtClock(s.evening.closedAt)}</span> · yatış hedefi{' '}
                <span className="mono">{s.evening.bedtime}</span>
              </p>
              {s.evening.done && <p className="muted small">Bitenler: {s.evening.done}</p>}
              {s.evening.tomorrow && <p className="muted small">Yarının önceliği: {s.evening.tomorrow}</p>}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
