import { useEffect, useState } from 'react';
import { useStore, getState } from './lib/store.js';
import { tick, isMine } from './lib/engine.js';
import { alertUser, keepAwake } from './lib/alerts.js';
import { useAuth } from './lib/auth.js';
import { useSyncStatus } from './lib/sync.js';
import { useRoute, go } from './lib/router.js';
import { Icon } from './components/ui.jsx';
import Landing, { Logo } from './screens/Landing.jsx';
import Auth from './screens/Auth.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Today from './screens/Today.jsx';
import Session from './screens/Session.jsx';
import Plan from './screens/Plan.jsx';
import Vision from './screens/Vision.jsx';
import History from './screens/History.jsx';
import Settings from './screens/Settings.jsx';
import Evening, { Closed } from './screens/Evening.jsx';

const TABS = [
  { id: 'bugun', name: 'Bugün', icon: 'today' },
  { id: 'planla', name: 'Planla', icon: 'plan' },
  { id: 'vision', name: 'Vision', icon: 'vision' },
  { id: 'gecmis', name: 'Geçmiş', icon: 'chart' },
  { id: 'ayarlar', name: 'Ayarlar', icon: 'gear' },
];

export default function App() {
  const auth = useAuth();
  const st = useStore();
  const route = useRoute();
  const theme = st?.settings.theme || 'auto';

  // Tema
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = theme === 'auto' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#121413' : '#F3EFE9');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  if (!auth.ready) return <Backdrop />;

  const [top, ...rest] = route;
  let page;
  if (top === 'app') {
    if (!auth.user && !auth.guest) page = <Auth mode="giris" />;
    else if (!st) page = null;
    else if (!st.onboarded) page = <Onboarding />;
    else page = <AppShell tab={rest[0] || 'bugun'} sub={rest.slice(1)} />;
  } else if (top === 'giris') {
    page = <Auth key={rest[0] || 'giris'} mode={rest[0] || 'giris'} />;
  } else {
    page = <Landing />;
  }
  return (
    <div className="app">
      <Backdrop />
      {page}
    </div>
  );
}

function Backdrop() {
  return (
    <div className="bg" aria-hidden="true">
      <i className="blob b1" />
      <i className="blob b2" />
      <i className="blob b3" />
    </div>
  );
}

function AppShell({ tab, sub }) {
  const st = useStore();
  const auth = useAuth();
  const sync = useSyncStatus();
  const [minimized, setMinimized] = useState(false);
  const [evening, setEvening] = useState(false);
  const [closed, setClosed] = useState(false);
  const sess = st.session;
  const mine = isMine(sess);
  const sessionId = sess && mine ? `${sess.key}/${sess.blockId}` : null;

  // Saniyede bir: zamanı gelen kontrol / uyarıları tetikle (sadece blok bu cihazdaysa)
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

  useEffect(() => {
    if (sessionId) setMinimized(false);
  }, [sessionId]);

  const awake = !!sess && mine && sess.phase !== 'review';
  useEffect(() => {
    keepAwake(awake);
  }, [awake]);

  const showSession = sess && mine && !minimized;
  const t = TABS.some((x) => x.id === tab) ? tab : 'bugun';
  const openTab = (id) => {
    setMinimized(true);
    go(`/app/${id}`);
  };

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Menü">
        <a className="brand" href="#/"><Logo /> <span>Odak</span></a>
        <nav className="side-nav">
          {TABS.map((x) => (
            <button key={x.id} className={`side-item ${t === x.id && !showSession ? 'on' : ''}`} onClick={() => openTab(x.id)}>
              <Icon name={x.icon} size={19} />
              <span>{x.name}</span>
            </button>
          ))}
        </nav>
        {sess && (
          <button className="side-session" onClick={() => setMinimized(false)}>
            <span className="row-dot" style={{ '--c': 'var(--p-c1)' }} /> Devam eden blok
          </button>
        )}
        <div className="side-foot">
          {auth.user ? (
            <span className="muted small ellipsis" title={auth.user.email}>
              {auth.user.email}
              <br />
              <span className={`sync-dot s-${sync}`} /> {sync === 'ok' ? 'eşitlendi' : sync === 'syncing' ? 'eşitleniyor' : sync === 'offline' ? 'çevrimdışı' : sync === 'error' ? 'eşitlenemedi' : ''}
            </span>
          ) : (
            <span className="muted small">Hesapsız · veriler bu cihazda</span>
          )}
        </div>
      </aside>

      {!showSession && (
        <main className="page">
          {t === 'bugun' && <Today onOpenSession={() => setMinimized(false)} onEvening={() => setEvening(true)} />}
          {t === 'planla' && <Plan view={sub[0]} param={sub[1]} />}
          {t === 'vision' && <Vision />}
          {t === 'gecmis' && <History />}
          {t === 'ayarlar' && <Settings />}
        </main>
      )}

      {!showSession && (
        <nav className="tabbar" aria-label="Ana menü">
          {TABS.map((x) => (
            <button key={x.id} className={`tab ${t === x.id ? 'on' : ''}`} aria-current={t === x.id} onClick={() => openTab(x.id)}>
              <Icon name={x.icon} size={20} />
              <span>{x.name}</span>
            </button>
          ))}
        </nav>
      )}

      {showSession && <Session onMinimize={() => { setMinimized(true); go('/app/bugun'); }} />}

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
