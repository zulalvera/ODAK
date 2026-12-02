// Blok oturumu: ısınma → odak → (dağıldım / araştırma / kontrol) → değerlendirme.
// Süreler zaman damgalarıyla tutulur; uygulama kapanıp açılsa da doğru hesaplanır.
import { update, getState, DEVICE_ID } from './store.js';
import { blockDurationMs } from './time.js';
import { WARMUP_MS, RESEARCH_MS } from './constants.js';

const rand = (s) => {
  const min = s.checkMin * 60e3;
  const max = Math.max(s.checkMax, s.checkMin) * 60e3;
  return min + Math.random() * (max - min);
};

export const elapsed = (sess, now = Date.now()) => sess.focusMs + (sess.segStart ? now - sess.segStart : 0);
export const remaining = (sess, now = Date.now()) => sess.targetMs - elapsed(sess, now);

const blockOf = (d, sess) => d.days[sess.key]?.blocks.find((b) => b.id === sess.blockId);

export function startBlock(key, blockId) {
  const now = Date.now();
  update((d) => {
    const b = d.days[key].blocks.find((x) => x.id === blockId);
    b.status = 'active';
    b.actualStart = now;
    d.session = {
      key,
      blockId,
      phase: 'warmup', // warmup | focus | away | review
      phaseStart: now,
      warmAsk: false,
      targetMs: blockDurationMs(b),
      focusMs: 0,
      segStart: now,
      nextCheckAt: null,
      pendingCheck: null,
      research: null, // { start, alerted }
      awayReason: null,
      device: DEVICE_ID, // blok bu cihazda yürüyor: uyarılar burada çalar
    };
  });
}

export function warmupContinue() {
  const now = Date.now();
  update((d) => {
    const s = d.session;
    s.phase = 'focus';
    s.warmAsk = false;
    s.phaseStart = now;
    s.nextCheckAt = now + rand(d.settings);
  });
}

function closeResearch(d, s, now) {
  if (!s.research) return;
  const b = blockOf(d, s);
  const r = b.research[b.research.length - 1];
  if (r && !r.end) {
    r.end = now;
    r.overran = now - r.start > RESEARCH_MS;
  }
  s.research = null;
}

function pause(d, s, reason, source, now) {
  if (s.segStart) {
    s.focusMs += now - s.segStart;
    s.segStart = null;
  }
  closeResearch(d, s, now);
  blockOf(d, s).interruptions.push({ reason, source, start: now, end: null });
  s.phase = 'away';
  s.awayReason = reason;
  s.phaseStart = now;
}

export function goAway(reason) {
  update((d) => pause(d, d.session, reason, 'button', Date.now()));
}

export function comeBack() {
  const now = Date.now();
  update((d) => {
    const s = d.session;
    const list = blockOf(d, s).interruptions;
    const last = list[list.length - 1];
    if (last && !last.end) last.end = now;
    s.phase = 'focus';
    s.phaseStart = now;
    s.segStart = now;
    s.awayReason = null;
    s.nextCheckAt = now + rand(d.settings);
  });
}

// answer: yes | no | break
export function answerCheck(answer, reason) {
  const now = Date.now();
  update((d) => {
    const s = d.session;
    const at = s.pendingCheck?.at || now;
    blockOf(d, s).checkins.push({ at, answeredAt: now, answer, reason: reason || null });
    s.pendingCheck = null;
    if (answer === 'yes') s.nextCheckAt = now + rand(d.settings);
    else if (answer === 'no') pause(d, s, reason || 'diger', 'checkin', now);
    else if (answer === 'break') pause(d, s, 'mola', 'checkin', now);
  });
}

export function startResearch() {
  const now = Date.now();
  update((d) => {
    const s = d.session;
    s.research = { start: now, alerted: false };
    blockOf(d, s).research.push({ start: now, end: null, overran: false });
  });
}
export function endResearch() {
  update((d) => closeResearch(d, d.session, Date.now()));
}

export function toReview() {
  const now = Date.now();
  update((d) => {
    const s = d.session;
    if (!s || s.phase === 'review') return;
    if (s.segStart) {
      s.focusMs += now - s.segStart;
      s.segStart = null;
    }
    closeResearch(d, s, now);
    const b = blockOf(d, s);
    const last = b.interruptions[b.interruptions.length - 1];
    if (last && !last.end) last.end = now;
    // Uygulama arka planda kaldıysa sayaç hedefin ötesine geçmiş olabilir: blok süresiyle sınırla
    s.focusMs = Math.min(s.focusMs, s.targetMs);
    b.focusMs = s.focusMs;
    b.endedAt = now;
    s.phase = 'review';
    s.warmAsk = false;
    s.pendingCheck = null;
    s.phaseStart = now;
  });
}

export function submitReview(result, missing) {
  update((d) => {
    const s = d.session;
    const b = blockOf(d, s);
    if (b) {
      b.result = result;
      b.missing = result === 'yes' ? '' : missing || '';
      b.status = 'done';
    }
    d.session = null;
  });
}

// Başka cihazda başlamış bloğu bu cihaza al
export function takeOver() {
  update((d) => {
    if (d.session) d.session.device = DEVICE_ID;
  });
}
export const isMine = (s) => !!s && (!s.device || s.device === DEVICE_ID);

// Saniyede bir çağrılır. Zamanı gelen olayı uygular ve hangi uyarının çalınacağını döndürür.
export function tick() {
  const s = getState()?.session;
  if (!s || !isMine(s)) return null;
  const now = Date.now();
  if (s.phase === 'warmup' && !s.warmAsk && now - s.phaseStart >= WARMUP_MS) {
    update((d) => { d.session.warmAsk = true; });
    return 'warmup';
  }
  if (s.phase === 'focus' && remaining(s, now) <= 0) {
    toReview();
    return 'end';
  }
  if (s.phase === 'focus' && s.research && !s.research.alerted && now - s.research.start >= RESEARCH_MS) {
    update((d) => { d.session.research.alerted = true; });
    return 'research';
  }
  if (s.phase === 'focus' && !s.research && !s.pendingCheck && s.nextCheckAt && now >= s.nextCheckAt) {
    update((d) => { d.session.pendingCheck = { at: now }; });
    return 'check';
  }
  return null;
}
