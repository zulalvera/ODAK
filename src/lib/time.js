export const pad = (n) => String(n).padStart(2, '0');
const H = 3600e3;

let START_HOUR = 5;
export const setDayStartHour = (h) => { START_HOUR = h; };

export const fmtKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayKey = (ts = Date.now()) => fmtKey(new Date(ts - START_HOUR * H));
export const keyToDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key, n) => {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return fmtKey(d);
};

// "13:00" → o günün zaman damgası. Gün başlangıç saatinden önceki saatler ertesi takvim gününe aittir.
export function hmToTs(key, hm) {
  const [h, m] = hm.split(':').map(Number);
  const d = keyToDate(key);
  if (h < START_HOUR) d.setDate(d.getDate() + 1);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
export const blockStart = (key, b) => hmToTs(key, b.start);
export function blockEnd(key, b) {
  const s = blockStart(key, b);
  let e = hmToTs(key, b.end);
  if (e <= s) e += 24 * H;
  return e;
}
export const blockDurationMs = (b) => blockEnd('2000-01-01', b) - blockStart('2000-01-01', b);

export function fmtClock(ts) {
  if (ts == null) return '–';
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const nowHM = () => fmtClock(Date.now());

// dakika cinsinden süre → "1 sa 25 dk"
export function fmtDur(ms) {
  const m = Math.round(Math.max(0, ms) / 60000);
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} sa ${r} dk` : `${h} sa`;
}
// geri sayım → "84:05"
export function fmtTimer(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}
// fark → "+25 dk" / "−10 dk" / "tam vaktinde"
export function fmtDelta(ms) {
  const m = Math.round(ms / 60000);
  if (Math.abs(m) < 1) return 'tam vaktinde';
  const a = fmtDur(Math.abs(m) * 60000);
  return m > 0 ? `${a} geç` : `${a} erken`;
}

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
const shortFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });
const wdFmt = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' });
export const fmtDate = (key) => dateFmt.format(keyToDate(key));
export const fmtShortDate = (key) => shortFmt.format(keyToDate(key));
export const fmtWeekday = (key) => wdFmt.format(keyToDate(key));

// Haftanın pazartesisi
export function weekStart(key) {
  const d = keyToDate(key);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return fmtKey(d);
}

// Grafikler için: zaman damgasını günün dakikasına çevir (gün başlangıcından önceki saatler 24+ olur)
export function minuteOfDay(ts) {
  const d = new Date(ts);
  let m = d.getHours() * 60 + d.getMinutes();
  if (d.getHours() < START_HOUR) m += 1440;
  return m;
}
export const fmtMinute = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(Math.round(m % 60))}`;

// Plan anahtarları
export const weekKeyOf = (key) => 'w:' + weekStart(key);
export const monthOf = (key) => key.slice(0, 7); // "2026-12"
export const monthKeyOf = (key) => 'm:' + monthOf(key);
export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
export function monthDays(month) {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`);
}
const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
export const fmtMonth = (month) => {
  const [y, m] = month.split('-').map(Number);
  return monthFmt.format(new Date(y, m - 1, 1));
};
