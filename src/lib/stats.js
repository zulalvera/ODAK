import { useEffect, useState } from 'react';
import { blockStart } from './time.js';
import { elapsed } from './engine.js';
import { REASONS } from './constants.js';
import { blockDurationMs } from './time.js';

// Ekranı belirli aralıklarla yenilemek için "şimdi"
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    const vis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [ms]);
  return now;
}

// Bir bloğun odak süresi (devam ediyorsa canlı)
export function blockFocus(b, key, session, now = Date.now()) {
  if (session && session.key === key && session.blockId === b.id && session.phase !== 'review') return elapsed(session, now);
  return b.focusMs || 0;
}

export function dayStats(key, day, session, now = Date.now()) {
  const blocks = day?.blocks || [];
  const started = blocks.filter((b) => b.actualStart);
  const firstBlock = started.reduce((a, b) => (!a || b.actualStart < a.actualStart ? b : a), null);
  const byProject = {};
  const byReason = Object.fromEntries(REASONS.map((r) => [r.id, 0]));
  let focus = 0;
  let interruptions = 0;
  let awayMs = 0;
  const checks = { yes: 0, no: 0, break: 0 };
  let research = 0;
  let researchOver = 0;
  for (const b of blocks) {
    const f = blockFocus(b, key, session, now);
    focus += f;
    byProject[b.project] = (byProject[b.project] || 0) + f;
    for (const i of b.interruptions) {
      interruptions++;
      byReason[i.reason] = (byReason[i.reason] || 0) + 1;
      awayMs += (i.end || now) - i.start;
    }
    for (const c of b.checkins) checks[c.answer] = (checks[c.answer] || 0) + 1;
    research += b.research.length;
    researchOver += b.research.filter((r) => r.overran).length;
  }
  const plannedMs = blocks.reduce((a, b) => a + blockDurationMs(b), 0);
  const results = { yes: 0, partial: 0, no: 0 };
  for (const b of blocks) if (b.result) results[b.result]++;
  return {
    wake: day?.wake || null,
    firstStart: firstBlock?.actualStart || null,
    firstDelay: firstBlock ? firstBlock.actualStart - blockStart(key, firstBlock) : null,
    planned: blocks.length,
    plannedMs,
    // verim = odak süresi / planlanan blok süresi
    efficiency: plannedMs ? focus / plannedMs : null,
    startedCount: started.length,
    results,
    focus,
    byProject,
    byReason,
    interruptions,
    awayMs,
    checks,
    research,
    researchOver,
    evening: day?.evening || null,
  };
}
