import { useState } from 'react';
import { useAuth, signIn, signUp, resetPassword, setNewPassword, signInWithGoogle, continueAsGuest, clearNotice } from '../lib/auth.js';
import { accountsEnabled, googleEnabled } from '../lib/supabase.js';
import { go } from '../lib/router.js';
import { Glass, Field } from '../components/ui.jsx';
import { Logo } from './Landing.jsx';

export default function Auth({ mode: initial = 'giris' }) {
  const auth = useAuth();
  const [mode, setMode] = useState(initial === 'kayit' ? 'signup' : 'signin'); // signin | signup | reset
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const guest = () => {
    continueAsGuest();
    go('/app/bugun');
  };

  if (auth.recovery) return <NewPassword />;

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    clearNotice();
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), pw);
        go('/app/bugun');
      } else if (mode === 'signup') {
        if (pw.length < 8) throw new Error('Şifre en az 8 karakter olmalı.');
        const r = await signUp(email.trim(), pw);
        if (r.needsConfirm) setInfo('Onay linki e-postana gönderildi. Linke tıkla, sonra buradan giriş yap.');
        else go('/app/bugun');
      } else {
        await resetPassword(email.trim());
        setInfo('Şifre sıfırlama linki e-postana gönderildi.');
      }
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <a className="brand" href="#/">
        <Logo /> <span>Odak</span>
      </a>
      <div className="card auth-card">
        <h1 className="display">{mode === 'signup' ? 'Hesap aç' : mode === 'reset' ? 'Şifreni sıfırla' : 'Giriş yap'}</h1>
        {!accountsEnabled ? (
          <>
            <p className="muted">
              Hesap sistemi henüz açılmadı. Şimdilik hesapsız kullanabilirsin: veriler bu cihazda durur, hesap açınca
              taşınır.
            </p>
            <Glass variant="tint" tint="c1" size="lg" className="wide" onClick={guest}>Hesapsız devam et</Glass>
          </>
        ) : (
          <>
            {auth.notice && <p className="ok-text small">{auth.notice}</p>}
            <form onSubmit={submit} className="auth-form">
              <Field label="E-posta">
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              {mode !== 'reset' && (
                <Field label="Şifre" hint={mode === 'signup' ? 'En az 8 karakter.' : null}>
                  <input
                    type="password"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={mode === 'signup' ? 8 : undefined}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                  />
                </Field>
              )}
              {err && <p className="error small" role="alert">{err}</p>}
              {info && <p className="ok-text small" role="status">{info}</p>}
              <Glass as="button" type="submit" variant="tint" tint="c1" size="lg" className="wide" disabled={busy}>
                {busy ? 'Bekle…' : mode === 'signup' ? 'Hesap aç' : mode === 'reset' ? 'Link gönder' : 'Giriş yap'}
              </Glass>
            </form>
            {googleEnabled && mode !== 'reset' && (
              <Glass className="wide" onClick={() => signInWithGoogle().catch((e2) => setErr(e2.message))}>Google ile devam et</Glass>
            )}
            <div className="auth-links">
              {mode === 'signin' && (
                <>
                  <button className="link" onClick={() => setMode('signup')}>Hesabın yok mu? Hesap aç</button>
                  <button className="link" onClick={() => setMode('reset')}>Şifremi unuttum</button>
                </>
              )}
              {mode !== 'signin' && <button className="link" onClick={() => setMode('signin')}>Giriş yap</button>}
            </div>
            <div className="auth-sep"><span>ya da</span></div>
            <Glass variant="ghost" className="wide" onClick={guest}>Hesapsız dene</Glass>
            <p className="muted small center">Hesapsız kayıtların, sonra hesap açınca hesabına taşınır.</p>
          </>
        )}
      </div>
    </div>
  );
}

function NewPassword() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      if (pw.length < 8) throw new Error('Şifre en az 8 karakter olmalı.');
      await setNewPassword(pw);
      go('/app/bugun');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth">
      <div className="card auth-card">
        <h1 className="display">Yeni şifre</h1>
        <form onSubmit={submit} className="auth-form">
          <Field label="Yeni şifre" hint="En az 8 karakter.">
            <input type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          {err && <p className="error small">{err}</p>}
          <Glass as="button" type="submit" variant="tint" tint="c1" size="lg" className="wide" disabled={busy}>Kaydet</Glass>
        </form>
      </div>
    </div>
  );
}
