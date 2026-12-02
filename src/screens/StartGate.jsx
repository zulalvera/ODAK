import { useState } from 'react';
import { update, getState } from '../lib/store.js';
import { startBlock } from '../lib/engine.js';
import { unlockAudio, askNotifyPermission } from '../lib/alerts.js';
import { Glass, Sheet, Field } from '../components/ui.jsx';

// "Başla"ya basınca: bitti tanımı yoksa önce yazdırır, sonra bloğu başlatır.
export function useStart(key) {
  const [pending, setPending] = useState(null);
  const [text, setText] = useState('');

  const go = (id) => {
    unlockAudio();
    askNotifyPermission();
    startBlock(key, id);
  };

  const requestStart = (b) => {
    if (getState().session) return;
    if (!b.done.trim()) {
      setText('');
      setPending(b.id);
      return;
    }
    go(b.id);
  };

  const confirm = () => {
    const t = text.trim();
    if (!t) return;
    update((d) => {
      d.days[key].blocks.find((x) => x.id === pending).done = t;
    });
    const id = pending;
    setPending(null);
    go(id);
  };

  const gate = (
    <Sheet open={!!pending} onClose={() => setPending(null)} title="Önce bitti tanımı">
      <p className="muted">"Üzerinde çalış" değil, bitince elinde ne olacak?</p>
      <Field label="Bitti sayılır eğer">
        <input
          autoFocus
          value={text}
          placeholder="ör. 1 davetiye export edildi"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirm()}
        />
      </Field>
      <Glass variant="tint" tint="davetiye" size="lg" className="wide" disabled={!text.trim()} onClick={confirm}>
        Kaydet ve başla
      </Glass>
    </Sheet>
  );

  return { requestStart, gate };
}
