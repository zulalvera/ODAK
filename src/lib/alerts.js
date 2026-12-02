// Ses, titreşim, bildirim ve ekranı açık tutma.
let ctx = null;

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    /* ses desteklenmiyor */
  }
}
// Herhangi bir dokunuş sesi açar (tarayıcılar ses için kullanıcı etkileşimi ister)
window.addEventListener('pointerdown', unlockAudio, { passive: true });

const TONES = {
  check: [659, 880, 659],
  warmup: [523, 784],
  research: [784, 587],
  end: [523, 659, 784, 1047],
};

export function chime(kind) {
  if (!ctx) return;
  const notes = TONES[kind] || TONES.check;
  notes.forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const t = ctx.currentTime + i * 0.2;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 1.5);
  });
}

const PATTERN = [300, 120, 300, 120, 500];
export const buzz = () => navigator.vibrate?.(PATTERN);

export async function askNotifyPermission() {
  try {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  } catch {
    /* yok say */
  }
}

const TEXT = {
  check: ['Şu an çalışıyor musun?', 'Kısa kontrol.'],
  warmup: ['5 dakika oldu', 'Devam mı?'],
  research: ['Araştırma süresi doldu', 'Seç ve geç.'],
  end: ['Blok bitti', 'Bitti tanımına ulaştın mı?'],
};

// Uygulama arka plandayken (ekran açık ama başka uygulamadaysan) bildirim de gönder
async function notify(kind) {
  if (document.visibilityState === 'visible') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const [title, body] = TEXT[kind];
    reg?.showNotification(title, { body, tag: 'odak', renotify: true, vibrate: PATTERN, icon: 'pwa-192x192.png' });
  } catch {
    /* yok say */
  }
}

export function alertUser(kind, settings) {
  if (settings.sound) chime(kind);
  if (settings.vibrate) buzz();
  notify(kind);
}

// Wake Lock: blok sırasında ekran kararmasın
let lock = null;
let want = false;
export async function keepAwake(on) {
  want = on;
  try {
    if (on && !lock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => {
        lock = null;
      });
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    /* desteklenmiyor ya da reddedildi */
  }
}
document.addEventListener('visibilitychange', () => {
  if (want && document.visibilityState === 'visible') keepAwake(true);
});
