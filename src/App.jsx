import { useEffect, useState } from 'react';
import { useStore, getState } from './lib/store.js';
import { tick } from './lib/engine.js';
import { alertUser, keepAwake } from './lib/alerts.js';
import { Icon } from './components/ui.jsx';
import Today from './screens/Today.jsx';
import Session from './screens/Session.jsx';
import History from './screens/History.jsx';
import Settings from './screens/Settings.jsx';
import Evening, { Closed } from './screens/Evening.jsx';

const TABS = [
  { id: 'today', name: 'Bugün', icon: 'today' },
  { id: 'history', name: 'Geçmiş', icon: 'chart' },
  { id: 'settings', name: 'Ayarlar', icon: 'gear' },
];

export default function App() {
  const st = useStore();
  const [tab, setTab] = useState('today');
  const [minimized, setMinimized] = useState(false);
  const [evening, setEvening] = useState(false);
  const [closed, setClosed] = useState(false);
  const sess = st.session;
  const sessionId = sess ? `${sess.key}/${sess.blockId}` : null;

  // Tema
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = st.settings.theme === 'auto' ? (mq.matches ? 'dark' : 'light') : st.settings.theme;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#121413' : '#F3EFE9');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [st.settings.theme]);

  // Saniyede bir: zamanı gelen kontrol / uyarıları tetikle
  useEffect(() => {
    if (!sessionId) return;
    const run = () => {
      const ev = tick();
      if (ev) {
        alertUser(ev, getState().settings);
        setMinimized(false);
      }
    };
    run();
    const id = setInterval(run, 1000);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', run);
    };
  }, [sessionId]);

  // Yeni blok başlayınca tam ekran aç
  useEffect(() => {
    if (sessionId) setMinimized(false);
  }, [sessionId]);

  // Blok sürerken ekran açık kalsın
  const awake = !!sess && sess.phase !== 'review';
  useEffect(() => {
    keepAwake(awake);
  }, [awake]);

  const showSession = sess && !minimized;

  return (
    <div className="app">
      <div className="bg" aria-hidden="true">
        <i className="blob b1" />
        <i className="blob b2" />
        <i className="blob b3" />
      </div>

      {!showSession && (
        <>
          <div className="page">
            {tab === 'today' && <Today onOpenSession={() => setMinimized(false)} onEvening={() => setEvening(true)} />}
            {tab === 'history' && <History />}
            {tab === 'settings' && <Settings />}
          </div>
          <nav className="tabbar" aria-label="Ana menü">
            {TABS.map((t) => (
              <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} aria-current={tab === t.id} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={20} />
                <span>{t.name}</span>
              </button>
            ))}
          </nav>
        </>
      )}

      {showSession && <Session onMinimize={() => { setMinimized(true); setTab('today'); }} />}

      <Evening
        open={evening}
        onClose={() => setEvening(false)}
        onClosed={() => {
          setEvening(false);
          setClosed(true);
        }}
      />
      {closed && <Closed onDismiss={() => setClosed(false)} />}
    </div>
  );
}
