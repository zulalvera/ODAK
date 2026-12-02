// Vision board görselleri.
// Hesapsız: cihazda (IndexedDB). Hesaplı: Supabase Storage'da, sadece sahibi görebilir.
import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { getState, update } from './store.js';

// ---- küçük IndexedDB sarmalayıcı ----
const DB = 'odak-images';
const db = () =>
  new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('img');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction('img', mode);
    const req = fn(tx.objectStore('img'));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
  });
}
const idbPut = (k, v) => idb('readwrite', (s) => s.put(v, k));
const idbGet = (k) => idb('readonly', (s) => s.get(k));
const idbDel = (k) => idb('readwrite', (s) => s.delete(k));

// Görseli en fazla 1400 px'e küçült, JPEG yap (yükleme hızlı, depolama az)
export async function resizeImage(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; // şeffaf PNG'ler JPEG'de siyah olmasın
  g.fillRect(0, 0, w, h);
  g.drawImage(bmp, 0, 0, w, h);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.84));
}

const pathFor = (userId, id) => `${userId}/${id}.jpg`;

// Kartın görselini kaydet; kart verisine konacak görsel bilgisini döndürür
export async function saveImage(user, id, blob) {
  if (user && supabase) {
    const path = pathFor(user.id, id);
    const { error } = await supabase.storage.from('vision').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
    if (error) throw error;
    await idbPut('cache:' + path, blob);
    return { path, v: Date.now() };
  }
  await idbPut(id, blob);
  return { local: true, v: Date.now() };
}

export async function deleteImage(user, id, image) {
  if (!image) return;
  try {
    if (image.path && supabase && user) {
      await supabase.storage.from('vision').remove([image.path]);
      await idbDel('cache:' + image.path);
    } else await idbDel(id);
  } catch {
    /* yok say */
  }
}

// Hesapsız iken eklenen görselleri hesaba geçince yükle
export async function uploadPendingImages(user) {
  const s = getState();
  if (!s || !supabase) return;
  for (const [id, item] of Object.entries(s.vision)) {
    if (item?.image?.local && !item.deleted) {
      try {
        const blob = await idbGet(id);
        if (!blob) continue;
        const image = await saveImage(user, id, blob);
        update((d) => {
          d.vision[id].image = image;
        });
      } catch (e) {
        console.warn('Görsel yüklenemedi', e);
      }
    }
  }
}

// Görselin gösterilecek adresi. İnternet yoksa cihazdaki kopyadan gösterir.
export function useImageUrl(id, image) {
  const [url, setUrl] = useState(null);
  const sig = image ? `${image.path || 'local'}:${image.v}` : '';
  useEffect(() => {
    let alive = true;
    let objUrl = null;
    (async () => {
      if (!image) return setUrl(null);
      try {
        if (image.local) {
          const b = await idbGet(id);
          if (b && alive) setUrl((objUrl = URL.createObjectURL(b)));
          return;
        }
        const cached = await idbGet('cache:' + image.path);
        if (cached && alive) {
          setUrl((objUrl = URL.createObjectURL(cached)));
          return;
        }
        if (!supabase) return;
        const { data, error } = await supabase.storage.from('vision').download(image.path);
        if (error) throw error;
        await idbPut('cache:' + image.path, data);
        if (alive) setUrl((objUrl = URL.createObjectURL(data)));
      } catch (e) {
        console.warn('Görsel açılamadı', e);
      }
    })();
    return () => {
      alive = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sig]);
  return url;
}
