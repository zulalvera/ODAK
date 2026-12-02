// Giriş durumu: hesapla mı, hesapsız mı, hiç seçilmedi mi.
import { useSyncExternalStore } from 'react';
import { supabase, redirectUrl } from './supabase.js';
import { openScope, closeScope, getScope, hasLegacy } from './store.js';
import { startSync, stopSync } from './sync.js';

const GUEST = 'odak.guest';
let auth = { ready: false, user: null, guest: localStorage.getItem(GUEST) === '1', recovery: false, notice: '' };
const listeners = new Set();
const set = (patch) => {
  auth = { ...auth, ...patch };
  listeners.forEach((l) => l());
};
export const useAuth = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => auth,
  );
export const getAuth = () => auth;

// Doğru veri kapsamını aç
function syncScope() {
  const want = auth.user ? auth.user.id : auth.guest ? 'guest' : null;
  if (want === getScope()) return;
  stopSync();
  if (!want) return closeScope();
  openScope(want);
  if (auth.user) startSync(auth.user);
}

export async function initAuth() {
  if (supabase) {
    // E-posta onay linkiyle gelindiyse (?code=...) oturumu tamamla
    const params = new URLSearchParams(location.search);
    const hadCode = params.has('code');
    const hadError = params.get('error_description');
    const { data } = await supabase.auth.getSession();
    set({ user: data.session?.user || null });
    if (hadCode || hadError) {
      if (!data.session) set({ notice: 'E-postan onaylandı. Şimdi giriş yapabilirsin.' });
      history.replaceState(null, '', location.pathname + (data.session ? '#/app/bugun' : '#/giris'));
    }
    supabase.auth.onAuthStateChange((event, session) => {
      set({ user: session?.user || null, recovery: event === 'PASSWORD_RECOVERY' ? true : auth.recovery });
      syncScope();
    });
  }
  // Eski sürümden kayıt varsa ve giriş seçilmemişse: sormadan hesapsız devam et, kayıtlar taşınsın
  if (!auth.user && !auth.guest && hasLegacy()) {
    localStorage.setItem(GUEST, '1');
    set({ guest: true });
  }
  set({ ready: true });
  syncScope();
}

export function continueAsGuest() {
  localStorage.setItem(GUEST, '1');
  set({ guest: true });
  syncScope();
}

export async function signOut() {
  if (auth.user) await supabase.auth.signOut();
  localStorage.removeItem(GUEST);
  set({ user: null, guest: false });
  syncScope();
}

const tr = (msg = '') => {
  if (/Invalid login credentials/i.test(msg)) return 'E-posta ya da şifre yanlış.';
  if (/Email not confirmed/i.test(msg)) return 'E-postanı henüz onaylamadın. Gelen kutuna bak.';
  if (/already registered|already been registered/i.test(msg)) return 'Bu e-postayla zaten hesap var. Giriş yap.';
  if (/Password should be at least/i.test(msg)) return 'Şifre en az 8 karakter olmalı.';
  if (/rate limit/i.test(msg)) return 'Çok fazla deneme oldu. Biraz sonra tekrar dene.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'İnternet bağlantısı yok gibi.';
  return msg || 'Bir şeyler ters gitti.';
};

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(tr(error.message));
}
export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectUrl() } });
  if (error) throw new Error(tr(error.message));
  return { needsConfirm: !data.session };
}
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectUrl() } });
  if (error) throw new Error(tr(error.message));
}
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() });
  if (error) throw new Error(tr(error.message));
}
export async function setNewPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(tr(error.message));
  set({ recovery: false });
}
export const clearNotice = () => set({ notice: '' });

// Hesabı ve tüm verileri sil (görseller + kayıtlar + hesap)
export async function deleteAccount() {
  const id = auth.user?.id;
  if (!id) return;
  const { data: files } = await supabase.storage.from('vision').list(id, { limit: 1000 });
  if (files?.length) await supabase.storage.from('vision').remove(files.map((f) => `${id}/${f.name}`));
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw new Error(tr(error.message));
  stopSync();
  closeScope();
  for (const suffix of ['', '.dirty', '.since']) localStorage.removeItem(`odak.v2.${id}${suffix}`);
  await supabase.auth.signOut().catch(() => {});
  localStorage.removeItem(GUEST);
  set({ user: null, guest: false });
}
