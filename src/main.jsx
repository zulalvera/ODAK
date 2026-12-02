import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import './styles.css';
import './desktop.css';
import App from './App.jsx';
import { initAuth } from './lib/auth.js';

// Offline çalışma: service worker. Yeni sürüm gelince bir sonraki açılışta otomatik güncellenir.
registerSW({ immediate: true });

initAuth();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
