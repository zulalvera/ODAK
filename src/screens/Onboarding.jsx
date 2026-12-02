import { useState } from 'react';
import { update, onboard, uid } from '../lib/store.js';
import { COLOR_SLOTS, MAX_PROJECTS, DEFAULT_SLOTS } from '../lib/constants.js';
import { Glass, Card, Icon } from '../components/ui.jsx';

// İlk girişte: öncelikler. Sıra = öncelik. Bunlardan varsayılan günlük plan üretilir.
export default function Onboarding() {
  const [names, setNames] = useState(['', '', '']);
  const filled = names.map((n) => n.trim()).filter(Boolean);
  const setAt = (i, v) => setNames((a) => a.map((x, j) => (j === i ? v : x)));

  const finish = () => {
    const projects = filled.slice(0, MAX_PROJECTS).map((name, i) => ({ id: uid(), name, color: COLOR_SLOTS[i] }));
    update((d) => onboard(d, projects));
  };

  return (
    <div className="onboard">
      <Card className="onboard-card">
        <p className="eyebrow">Başlamadan önce</p>
        <h1 className="display">Şu an üzerinde çalıştığın işler neler?</h1>
        <p className="muted">
          Önem sırasıyla yaz. 1 numara en önemlisi. Geçmiş ekranı, zamanının gerçekte nereye gittiğini bu sırayla
          karşılaştırır.
        </p>
        <ol className="ob-list">
          {names.map((n, i) => (
            <li key={i}>
              <span className="row-dot" style={{ '--c': `var(--p-${COLOR_SLOTS[i]})` }} />
              <input
                value={n}
                autoFocus={i === 0}
                placeholder={['ör. Portfolyo sitesi', 'ör. İçerik üretimi', 'ör. Müşteri işleri', 'ör. Öğrenme'][i]}
                onChange={(e) => setAt(i, e.target.value)}
              />
            </li>
          ))}
        </ol>
        {names.length < MAX_PROJECTS && (
          <button className="link" onClick={() => setNames((a) => [...a, ''])}>
            <Icon name="plus" size={14} /> bir tane daha
          </button>
        )}
        <p className="muted small">
          İlk {Math.min(filled.length, DEFAULT_SLOTS.length) || 'birkaç'} iş için günlük blok planı hazırlanır (
          {DEFAULT_SLOTS.map((s) => s.start).join(', ')}). Saatleri sonra değiştirirsin.
        </p>
        <Glass variant="tint" tint="c1" size="lg" className="wide" disabled={!filled.length} onClick={finish}>
          Başla
        </Glass>
      </Card>
    </div>
  );
}
