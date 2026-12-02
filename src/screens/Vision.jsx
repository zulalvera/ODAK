import { useEffect, useRef, useState } from 'react';
import { useStore, update, uid } from '../lib/store.js';
import { dayKey, monthOf, monthDays, fmtDur } from '../lib/time.js';
import { allProjects, projectById } from '../lib/projects.js';
import { dayStats } from '../lib/stats.js';
import { resizeImage, saveImage, deleteImage, useImageUrl } from '../lib/images.js';
import { useAuth } from '../lib/auth.js';
import { Glass, Card, Sheet, Field, Chips, Icon, ProjectTag } from '../components/ui.jsx';

export default function Vision() {
  const st = useStore();
  const [edit, setEdit] = useState(null); // id | 'new'
  const items = Object.values(st.vision)
    .filter((v) => v && !v.deleted)
    .sort((a, b) => a.createdAt - b.createdAt);

  // Bu ay her projeye harcanan odak
  const month = monthOf(dayKey());
  const focusBy = {};
  for (const k of monthDays(month)) {
    const d = st.days[k];
    if (!d) continue;
    const s = dayStats(k, d, st.session);
    for (const p in s.byProject) focusBy[p] = (focusBy[p] || 0) + s.byProject[p];
  }

  return (
    <div className="screen vision">
      <header className="top">
        <div>
          <p className="eyebrow">Vision board</p>
          <h1 className="display">Neye doğru gidiyorum?</h1>
        </div>
        <Glass size="sm" onClick={() => setEdit('new')}><Icon name="plus" size={18} /> Kart</Glass>
      </header>

      {items.length === 0 ? (
        <Card className="vision-empty">
          <p className="hero-label">Henüz kart yok</p>
          <p className="muted">
            Bir görsel ve bir cümle: ulaşmak istediğin yer. Kartı bir projeye bağlarsan, bu ay o projeye ne kadar odak
            verdiğin kartın üstünde görünür.
          </p>
          <Glass variant="tint" tint="c1" onClick={() => setEdit('new')}>İlk kartı ekle</Glass>
        </Card>
      ) : (
        <div className="board">
          {items.map((it) => (
            <VisionCard key={it.id} it={it} focus={it.project ? focusBy[it.project] || 0 : null} onClick={() => setEdit(it.id)} />
          ))}
        </div>
      )}

      <VisionSheet id={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

function VisionCard({ it, focus, onClick }) {
  const url = useImageUrl(it.id, it.image);
  const p = it.project ? projectById(it.project) : null;
  return (
    <button className="vcard" onClick={onClick} style={p ? { '--c': `var(--p-${p.color})` } : undefined}>
      {it.image && (
        <span className="vcard-img">
          {url ? <img src={url} alt="" loading="lazy" /> : <span className="vcard-ph" />}
        </span>
      )}
      <span className="vcard-body">
        {it.title && <span className="vcard-title">{it.title}</span>}
        {it.note && <span className="vcard-note">{it.note}</span>}
        {p && (
          <span className="vcard-foot">
            <ProjectTag id={it.project} />
            <span className="mono small">bu ay {fmtDur(focus)}</span>
          </span>
        )}
      </span>
    </button>
  );
}

function VisionSheet({ id, onClose }) {
  const st = useStore();
  const auth = useAuth();
  const existing = id && id !== 'new' ? st.vision[id] : null;
  const [f, setF] = useState(null);
  const [file, setFile] = useState(null); // yeni seçilen görsel (Blob)
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const inputRef = useRef(null);
  const currentUrl = useImageUrl(existing?.id, existing?.image);

  useEffect(() => {
    setErr('');
    setFile(null);
    setPreview(null);
    setConfirmDel(false);
    if (!id) return setF(null);
    setF(existing ? { title: existing.title, note: existing.note, project: existing.project || 'none', removeImage: false } : { title: '', note: '', project: 'none', removeImage: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  if (!id || !f) return null;
  const projects = [{ id: 'none', name: 'Projesiz', color: 'diger' }, ...allProjects(st).filter((p) => p.id !== 'diger')];

  const pick = async (e) => {
    const fl = e.target.files?.[0];
    if (!fl) return;
    try {
      const blob = await resizeImage(fl);
      setFile(blob);
      setPreview(URL.createObjectURL(blob));
      setF((o) => ({ ...o, removeImage: false }));
    } catch {
      setErr('Bu görsel açılamadı. JPG ya da PNG dene.');
    }
  };

  const save = async () => {
    if (!f.title.trim() && !f.note.trim() && !file && !existing?.image) return;
    setBusy(true);
    setErr('');
    const vid = existing?.id || uid();
    try {
      let image = existing?.image || null;
      if (f.removeImage && image) {
        await deleteImage(auth.user, vid, image);
        image = null;
      }
      if (file) image = await saveImage(auth.user, vid, file);
      update((d) => {
        d.vision[vid] = {
          id: vid,
          title: f.title.trim(),
          note: f.note.trim(),
          project: f.project === 'none' ? null : f.project,
          image,
          createdAt: existing?.createdAt || Date.now(),
        };
      });
      onClose();
    } catch (e) {
      console.warn(e);
      setErr(navigator.onLine ? 'Görsel yüklenemedi. Tekrar dene.' : 'İnternet yok: görsel yüklemek için bağlantı gerekli.');
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!confirmDel) return setConfirmDel(true);
    await deleteImage(auth.user, existing.id, existing.image);
    update((d) => {
      d.vision[existing.id] = { id: existing.id, deleted: true, createdAt: existing.createdAt };
    });
    onClose();
  };

  const shown = preview || (!f.removeImage && existing?.image ? currentUrl : null);

  return (
    <Sheet open onClose={onClose} title={existing ? 'Kartı düzenle' : 'Yeni kart'} tall>
      <div className="vpick">
        {shown ? (
          <div className="vpick-img">
            <img src={shown} alt="" />
            <div className="vpick-actions">
              <Glass size="sm" onClick={() => inputRef.current?.click()}>Değiştir</Glass>
              <Glass size="sm" variant="ghost" onClick={() => { setFile(null); setPreview(null); setF((o) => ({ ...o, removeImage: true })); }}>
                Kaldır
              </Glass>
            </div>
          </div>
        ) : (
          <button className="vpick-empty" onClick={() => inputRef.current?.click()}>
            <Icon name="image" size={26} />
            <span>Görsel ekle</span>
            <span className="muted small">isteğe bağlı</span>
          </button>
        )}
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={pick} />
      </div>
      <Field label="Başlık">
        <input value={f.title} placeholder="ör. Kendi stüdyom" onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="Not">
        <textarea rows={2} value={f.note} placeholder="Neden önemli, nasıl görünecek?" onChange={(e) => setF({ ...f, note: e.target.value })} />
      </Field>
      <Field label="Proje" group hint="Bağlarsan bu ay o projeye verdiğin odak kartta görünür.">
        <Chips options={projects} value={f.project} onChange={(v) => setF({ ...f, project: v })} colorKey />
      </Field>
      {err && <p className="error small">{err}</p>}
      <div className="row-btns">
        {existing && (
          <Glass variant="ghost" className={confirmDel ? 'danger' : ''} onClick={del}>
            {confirmDel ? 'Emin misin? Sil' : 'Sil'}
          </Glass>
        )}
        <Glass variant="tint" tint="c1" size="lg" className="grow" disabled={busy} onClick={save}>
          {busy ? 'Kaydediliyor…' : 'Kaydet'}
        </Glass>
      </div>
    </Sheet>
  );
}
