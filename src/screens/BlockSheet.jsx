import { useEffect, useState } from 'react';
import { useStore, update, makeBlock, sortBlocks, emptyDay } from '../lib/store.js';
import { allProjects, colorOf } from '../lib/projects.js';
import { blockDurationMs, fmtDur } from '../lib/time.js';
import { Glass, Sheet, Field, Chips } from '../components/ui.jsx';

export default function BlockSheet({ dayKeyStr, blockId, onClose }) {
  const st = useStore();
  const day = st.days[dayKeyStr];
  const existing = blockId && blockId !== 'new' ? day?.blocks.find((b) => b.id === blockId) : null;
  const [f, setF] = useState(null);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    setConfirmDel(false);
    if (!blockId) return setF(null);
    if (existing) setF({ title: existing.title, start: existing.start, end: existing.end, project: existing.project, done: existing.done });
    else {
      const last = day?.blocks[day.blocks.length - 1];
      setF({ title: '', start: last ? last.end : '13:00', end: '', project: st.projects[0]?.id || 'diger', done: '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockId]);

  if (!blockId || !f) return null;
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: typeof v === 'string' ? v : v.target.value }));
  const isActive = st.session?.blockId === blockId;
  const valid = f.title.trim() && f.start && f.end && f.start !== f.end;
  const dur = valid ? blockDurationMs(f) : 0;

  const save = () => {
    if (!valid) return;
    update((d) => {
      d.days[dayKeyStr] ||= emptyDay();
      const blocks = d.days[dayKeyStr].blocks;
      const data = { ...f, title: f.title.trim(), done: f.done.trim() };
      if (existing) Object.assign(blocks.find((b) => b.id === blockId), data);
      else blocks.push(makeBlock(data));
      sortBlocks(blocks);
    });
    onClose();
  };

  const del = () => {
    if (!confirmDel) return setConfirmDel(true);
    update((d) => {
      d.days[dayKeyStr].blocks = d.days[dayKeyStr].blocks.filter((b) => b.id !== blockId);
    });
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title={existing ? 'Bloğu düzenle' : 'Yeni blok'} tall>
      <Field label="Başlık">
        <input value={f.title} placeholder="ör. Tasarım" onChange={set('title')} />
      </Field>
      <div className="two">
        <Field label="Başlangıç">
          <input type="time" value={f.start} onChange={set('start')} />
        </Field>
        <Field label="Bitiş" hint={dur ? fmtDur(dur) : ' '}>
          <input type="time" value={f.end} onChange={set('end')} />
        </Field>
      </div>
      <Field label="Proje" group>
        <Chips options={allProjects(st)} value={f.project} onChange={set('project')} colorKey />
      </Field>
      <Field label="Bitti sayılır eğer" hint="Ölçülebilir bir sonuç yaz. Başlamadan önce zorunlu.">
        <textarea rows={2} value={f.done} placeholder="ör. 1 tasarım export edildi" onChange={set('done')} />
      </Field>
      {isActive && <p className="muted small">Bu blok şu an devam ediyor. Süre değişikliği sonraki başlatmada geçerli olur.</p>}
      <div className="row-btns">
        {existing && !isActive && (
          <Glass variant="ghost" className={confirmDel ? 'danger' : ''} onClick={del}>
            {confirmDel ? 'Emin misin? Sil' : 'Sil'}
          </Glass>
        )}
        <Glass variant="tint" tint={colorOf(f.project)} size="lg" className="grow" disabled={!valid} onClick={save}>
          Kaydet
        </Glass>
      </div>
    </Sheet>
  );
}
