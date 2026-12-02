import { useSyncExternalStore } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_TEMPLATE } from './constants.js';
import { addDays, setDayStartHour } from './time.js';

const KEY = 'odak.v1';
const listeners = new Set();

export const uid = () => Math.random().toString(36).slice(2, 10);

function fresh() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    template: DEFAULT_TEMPLATE.map((b) => ({ ...b })),
    days: {},
    session: null,
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    const base = fresh();
    return { ...base, ...s, settings: { ...base.settings, ...(s.settings || {}) } };
  } catch {
    return fresh();
  }
}

let state = load();
setDayStartHour(state.settings.dayStartHour);

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Kaydedilemedi', e);
  }
}

export const getState = () => state;

// Her değişiklik: kopya üzerinde çalış, kaydet, dinleyicilere haber ver.
export function update(fn) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  setDayStartHour(state.settings.dayStartHour);
  save();
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useStore = () => useSyncExternalStore(subscribe, () => state);

// Başka sekmede değişirse senkron kal
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((l) => l());
  }
});

// Tarayıcıdan verinin silinmemesini iste (yüklü PWA'da genelde otomatik verilir)
navigator.storage?.persist?.().catch(() => {});

export const emptyDay = () => ({ blocks: [], wake: null, top1: '', evening: null });

export function makeBlock(b) {
  return {
    id: uid(),
    title: b.title || '',
    start: b.start || '13:00',
    end: b.end || '14:30',
    project: b.project || 'diger',
    done: b.done || '',
    status: 'planned', // planned | active | done
    actualStart: null,
    endedAt: null,
    focusMs: 0,
    interruptions: [],
    checkins: [],
    research: [],
    result: null, // yes | partial | no
    missing: '',
  };
}

const sortVal = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return (h < state.settings.dayStartHour ? h + 24 : h) * 60 + m;
};
export const sortBlocks = (blocks) => blocks.sort((a, b) => sortVal(a.start) - sortVal(b.start));

// Gün yoksa varsayılan plandan oluştur. Önceki akşamın "yarının önceliği" bugünün 1 numaralı işi olur.
export function ensureDay(draft, key) {
  if (draft.days[key]) return draft.days[key];
  const day = emptyDay();
  day.blocks = sortBlocks(draft.template.map(makeBlock));
  const prev = draft.days[addDays(key, -1)];
  if (prev?.evening?.tomorrow) day.top1 = prev.evening.tomorrow;
  draft.days[key] = day;
  return day;
}

// Bir günün planını (saat, başlık, proje, bitti tanımı) başka bir güne kopyala. Kayıtlar kopyalanmaz.
export function copyPlanTo(draft, fromKey, toKey) {
  const src = draft.days[fromKey];
  if (!src) return;
  const target = draft.days[toKey] || emptyDay();
  target.blocks = sortBlocks(
    src.blocks.map((b) => makeBlock({ title: b.title, start: b.start, end: b.end, project: b.project, done: b.done })),
  );
  if (!target.top1 && src.evening?.tomorrow) target.top1 = src.evening.tomorrow;
  draft.days[toKey] = target;
}
