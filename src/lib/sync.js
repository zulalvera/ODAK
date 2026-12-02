// Hesaplı kullanımda cihaz ↔ sunucu eşitleme.
// Her doküman (profil, gün, plan, vision kartı) ayrı satır; çakışmada son değiştirilen kazanır.
import { useSyncExternalStore } from 'react';
import { supabase } from './supabase.js';
import { getState, getDirty, docData, splitKey, applyRemote, clearDirty, onStoreChange, importLocalIfEmpty } from './store.js';
import { uploadPendingImages } from './images.js';

let user = null;
let timer = null;
let pollId = null;
let unsub = null;
let since = 0;
let status = 'idle'; // idle | syncing | ok | offline | error
const listeners = new Set();
const setStatus = (s) => {
  status = s;
  listeners.forEach((l) => l());
};
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );

const sinceKey = () => `odak.v2.${user.id}.since`;

async function pull() {
  if (!user || !navigator.onLine) return null;
  // Sunucu tek seferde en fazla 1000 satır verir: sayfa sayfa çek
  const all = [];
  const from = Math.max(0, since - 5 * 60e3);
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase
      .from('docs')
      .select('kind,key,data,updated_at')
      .gt('updated_at', from)
      .order('updated_at', { ascending: true })
      .order('kind')
      .order('key')
      .range(offset, offset + 999);
    if (error) throw error;
    all.push(...data);
    if (data.length < 1000) break;
  }
  if (all.length) {
    applyRemote(all);
    since = Math.max(since, ...all.map((r) => r.updated_at));
    localStorage.setItem(sinceKey(), String(since));
  }
  return all;
}

async function push() {
  if (!user || !navigator.onLine) return;
  const s = getState();
  const keys = [...getDirty()];
  if (!s || !keys.length) return;
  const sentAt = {};
  const rows = keys.map((k) => {
    const [kind, key] = splitKey(k);
    sentAt[k] = s.at[k] || Date.now();
    return { user_id: user.id, kind, key, data: docData(s, k) ?? null, updated_at: sentAt[k] };
  });
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from('docs').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,kind,key' });
    if (error) throw error;
  }
  clearDirty(keys, sentAt);
}

async function run(fn) {
  if (!navigator.onLine) return setStatus('offline');
  setStatus('syncing');
  try {
    await fn();
    setStatus('ok');
  } catch (e) {
    console.warn('Eşitleme hatası', e);
    setStatus(navigator.onLine ? 'error' : 'offline');
  }
}

const schedulePush = () => {
  clearTimeout(timer);
  timer = setTimeout(() => run(push), 1200);
};
const onVisible = () => document.visibilityState === 'visible' && run(async () => { await push(); await pull(); });
const onOnline = () => run(async () => { await push(); await pull(); });

export async function startSync(u) {
  stopSync();
  user = u;
  since = Number(localStorage.getItem(sinceKey()) || 0);
  await run(async () => {
    const first = since === 0;
    const rows = await pull();
    // Hesap sunucuda boşsa: bu cihazdaki eski / hesapsız kayıtları hesaba taşı
    if (first && rows && rows.length === 0) importLocalIfEmpty({ withGuest: true });
    await uploadPendingImages(user);
    await push();
  });
  unsub = onStoreChange(schedulePush);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', () => setStatus('offline'));
  pollId = setInterval(() => document.visibilityState === 'visible' && run(pull), 45e3);
}

export function stopSync() {
  clearTimeout(timer);
  clearInterval(pollId);
  unsub?.();
  unsub = null;
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('online', onOnline);
  user = null;
  setStatus('idle');
}

export const syncNow = () => run(async () => { await push(); await pull(); });
