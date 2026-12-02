// Basit adres yönlendirme (#/app/bugun gibi). GitHub Pages'te sayfa yenilense de çalışır.
import { useEffect, useState } from 'react';

const parse = () => {
  const h = location.hash.replace(/^#/, '') || '/';
  return h.split('/').filter(Boolean);
};

export function useRoute() {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const f = () => setR(parse());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}

export function go(path) {
  if (location.hash !== '#' + path) location.hash = path;
  window.scrollTo(0, 0);
}
