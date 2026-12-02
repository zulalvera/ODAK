// Uygulama verisi. Her hesap (ya da hesapsız kullanım) ayrı bir "kapsam"da tutulur.
// Veri parçalara (doküman) bölünür: profil, oturum, her gün, her plan, her vision kartı.
// Değişen parçalar "kirli" işaretlenir; eşitleme (sync.js) bunları sunucuya gönderir.
import { useSyncExternalStore } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_SLOTS } from './constants.js';
import { addDays, setDayStartHour } from './time.js';

const PREFIX = 'odak.v2.';
const LEGACY = 'odak.v1';
const listeners = new Set();

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

// Bu cihazın kimliği (bir blok hangi cihazda çalışıyor, bilmek için)
export const DEVICE_ID = (() => {
  let d = localStorage.getItem('odak.device');
  if (!d) {
    d = uid();
    localStorage.setItem('odak.device', d);
  }
  return d;
})();

export function fresh() {
  return {
    version: 2,
    settings: { ...DEFAULT_SETTINGS },
    projects: [],
    template: [],
    onboarded: false,
    days: {},
    session: null,
    plans: {}, // 'w:2026-11-30' | 'm:2026-12' → { goals: [] }
    vision: {}, // id → kart
    at: {}, // doküman anahtarı → son değişiklik zamanı
  };
}

let scope = null;
let state = null;
let dirty = new Set();
let cache = new Map(); // doküman anahtarı → JSON (değişiklik tespiti için)

const keyOf = (s) => PREFIX + s;
const dirtyKeyOf = (s) => PREFIX + s + '.dirty';

function read(s) {
  try {
    const raw = localStorage.getItem(keyOf(s));
    if (!raw) return null;
    const v = JSON.parse(raw);
    const base = fresh();
    return { ...base, ...v, settings: { ...base.settings, ...(v.settings || {}) } };
  } catch {
    return null;
  }
}

// ---- dokümanlar ----
export function docsOf(s) {
  const m = new Map();
  m.set('profile/main', { settings: s.settings, projects: s.projects, template: s.template, onboarded: s.onboarded });
  m.set('session/main', s.session);
  for (const k in s.days) m.set('day/' + k, s.days[k]);
  for (const k in s.plans) m.set('plan/' + k, s.plans[k]);
  for (const k in s.vision) m.set('vision/' + k, s.vision[k]);
  return m;
}
export function docData(s, docKey) {
  const [kind, key] = splitKey(docKey);
  if (kind === 'profile') return { settings: s.settings, projects: s.projects, template: s.template, onboarded: s.onboarded };
  if (kind === 'session') return s.session;
  if (kind === 'day') return s.days[key];
  if (kind === 'plan') return s.plans[key];
  if (kind === 'vision') return s.vision[key];
  return null;
}
export const splitKey = (k) => {
  const i = k.indexOf('/');
  return [k.slice(0, i), k.slice(i + 1)];
};
function setDoc(s, kind, key, data) {
  if (kind === 'profile') {
    if (!data) return;
    s.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
    s.projects = data.projects || [];
    s.template = data.template || [];
    s.onboarded = !!data.onboarded;
  } else if (kind === 'session') s.session = data || null;
  else if (kind === 'day') s.days[key] = data;
  else if (kind === 'plan') s.plans[key] = data;
  else if (kind === 'vision') s.vision[key] = data;
}

function rebuildCache() {
  cache = new Map();
  for (const [k, v] of docsOf(state)) cache.set(k, JSON.stringify(v ?? null));
}

function persist() {
  if (!scope) return;
  try {
    localStorage.setItem(keyOf(scope), JSON.stringify(state));
    localStorage.setItem(dirtyKeyOf(scope), JSON.stringify([...dirty]));
  } catch (e) {
    console.error('Kaydedilemedi', e);
  }
}
const emit = () => listeners.forEach((l) => l());

// ---- kapsam aç / kapat ----
export function openScope(s) {
  scope = s;
  state = read(s) || fresh();
  try {
    dirty = new Set(JSON.parse(localStorage.getItem(dirtyKeyOf(s)) || '[]'));
  } catch {
    dirty = new Set();
  }
  rebuildCache();
  // Hesapsız kullanımda eski (v1) kayıtlar hemen taşınır.
  // Hesapta ise sync.js önce sunucuya bakar; sunucu boşsa importLocalIfEmpty çağırır.
  if (s === 'guest') importLocalIfEmpty({ withGuest: false });
  setDayStartHour(state.settings.dayStartHour);
  persist();
  emit();
}

// Kapsam boşsa: eski v1 kayıtlarını, yoksa (istenirse) hesapsız kayıtları buraya taşı.
export function importLocalIfEmpty({ withGuest }) {
  const empty = !state.onboarded && Object.keys(state.days).length === 0;
  if (!empty) return false;
  const legacy = readLegacy();
  const guest = withGuest && scope !== 'guest' ? read('guest') : null;
  const src = legacy || (guest && guest.onboarded ? guest : null);
  if (!src) return false;
  update((d) => {
    Object.assign(d, { ...src, session: null, at: {} });
  });
  if (legacy) {
    localStorage.setItem(LEGACY + '.tasindi', localStorage.getItem(LEGACY));
    localStorage.removeItem(LEGACY);
  }
  return true;
}
export function closeScope() {
  scope = null;
  state = null;
  dirty = new Set();
  cache = new Map();
  emit();
}
export const getScope = () => scope;
export const getState = () => state;
export const getDirty = () => dirty;

// Her değişiklik: kopya üzerinde çalış, değişen dokümanları bul, kaydet, haber ver.
export function update(fn) {
  if (!state) return;
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  const now = Date.now();
  for (const [k, v] of docsOf(state)) {
    const j = JSON.stringify(v ?? null);
    if (cache.get(k) !== j) {
      cache.set(k, j);
      state.at[k] = now;
      dirty.add(k);
    }
  }
  setDayStartHour(state.settings.dayStartHour);
  persist();
  emit();
}

// Sunucudan gelen dokümanları uygula (daha yeniyse). Kirli işaretlemez.
export function applyRemote(rows) {
  if (!state || !rows.length) return 0;
  const draft = structuredClone(state);
  let n = 0;
  for (const r of rows) {
    const k = `${r.kind}/${r.key}`;
    const local = draft.at[k] || 0;
    if (r.updated_at > local) {
      setDoc(draft, r.kind, r.key, r.data);
      draft.at[k] = r.updated_at;
      dirty.delete(k);
      n++;
    }
  }
  if (!n) return 0;
  state = draft;
  rebuildCache();
  setDayStartHour(state.settings.dayStartHour);
  persist();
  emit();
  return n;
}
export function clearDirty(keys, sentAt) {
  for (const k of keys) if ((state?.at[k] || 0) <= sentAt[k]) dirty.delete(k);
  persist();
}
export function markAllDirty() {
  if (!state) return;
  for (const k of docsOf(state).keys()) {
    dirty.add(k);
    state.at[k] ||= Date.now();
  }
  persist();
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const onStoreChange = subscribe;

// Başka sekmede değişirse senkron kal
window.addEventListener('storage', (e) => {
  if (scope && e.key === keyOf(scope)) {
    state = read(scope) || fresh();
    rebuildCache();
    emit();
  }
});

navigator.storage?.persist?.().catch(() => {});

// ---- eski (v1) kayıtları taşı ----
const LEGACY_PROJECTS = [
  { id: 'davetiye', name: 'Davetiye', color: 'c1' },
  { id: 'sosyal', name: 'Sosyal medya', color: 'c2' },
  { id: 'alperen', name: 'Alperen', color: 'c3' },
  { id: 'nexus', name: 'Nexus', color: 'c4' },
];
function readLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return {
      ...fresh(),
      settings: { ...DEFAULT_SETTINGS, ...(v.settings || {}) },
      projects: LEGACY_PROJECTS,
      template: v.template || [],
      onboarded: true,
      days: v.days || {},
      session: v.session || null,
    };
  } catch {
    return null;
  }
}
export const hasLegacy = () => !!localStorage.getItem(LEGACY);

// ---- gün / blok yardımcıları ----
export const emptyDay = () => ({ blocks: [], wake: null, top1: '', evening: null });

export function makeBlock(b) {
  return {
    id: uid(),
    title: b.title || '',
    start: b.start || '10:00',
    end: b.end || '11:30',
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
  return (h < (state?.settings.dayStartHour ?? 5) ? h + 24 : h) * 60 + m;
};
export const sortBlocks = (blocks) => blocks.sort((a, b) => sortVal(a.start) - sortVal(b.start));

// Bugün için gün yoksa varsayılan plandan oluştur. Önceki akşamın "yarının önceliği" 1 numaralı iş olur.
export function ensureDay(draft, key) {
  if (draft.days[key]) return draft.days[key];
  const day = emptyDay();
  day.blocks = sortBlocks(draft.template.map(makeBlock));
  const prev = draft.days[addDays(key, -1)];
  if (prev?.evening?.tomorrow) day.top1 = prev.evening.tomorrow;
  draft.days[key] = day;
  return day;
}

// Planı (saat, başlık, proje, bitti tanımı) başka bir güne kopyala. Kayıtlar kopyalanmaz.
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
export function applyTemplate(draft, key) {
  const target = draft.days[key] || emptyDay();
  target.blocks = sortBlocks(draft.template.map(makeBlock));
  const prev = draft.days[addDays(key, -1)];
  if (!target.top1 && prev?.evening?.tomorrow) target.top1 = prev.evening.tomorrow;
  draft.days[key] = target;
}

// İlk kurulum: projelerden varsayılan plan üret
export function onboard(draft, projects) {
  draft.projects = projects;
  draft.template = projects.slice(0, DEFAULT_SLOTS.length).map((p, i) => ({
    title: p.name,
    project: p.id,
    done: '',
    ...DEFAULT_SLOTS[i],
  }));
  draft.onboarded = true;
}
