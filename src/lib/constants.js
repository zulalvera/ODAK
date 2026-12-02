// Proje renk yuvaları: renk projeye bir kez atanır, öncelik sırası değişse de değişmez.
// (Renk körlüğü testinden geçmiş 4 renk + "Diğer" için gri.)
export const COLOR_SLOTS = ['c1', 'c2', 'c3', 'c4'];
export const MAX_PROJECTS = 4;
export const DIGER = { id: 'diger', name: 'Diğer', color: 'diger' };

export const REASONS = [
  { id: 'telefon', name: 'Telefon' },
  { id: 'mola', name: 'Tuvalet / mola' },
  { id: 'ev', name: 'Ev / aile' },
  { id: 'arastirma', name: 'Araştırmaya kaydım' },
  { id: 'diger', name: 'Diğer' },
];
export const reasonName = (id) => (REASONS.find((r) => r.id === id) || { name: id }).name;

export const WARMUP_MS = 5 * 60 * 1000;
export const RESEARCH_MS = 15 * 60 * 1000;

export const DEFAULT_SETTINGS = {
  theme: 'auto', // auto | light | dark
  bedtime: '00:30',
  checkMin: 20,
  checkMax: 35,
  sound: true,
  vibrate: true,
  dayStartHour: 5, // gün 05:00'te döner: gece 03:00 hâlâ "bugün" sayılır
};

// Yeni kullanıcı için blok saatleri (ilk projelerden doldurulur)
export const DEFAULT_SLOTS = [
  { start: '10:00', end: '11:30' },
  { start: '14:00', end: '15:30' },
  { start: '20:00', end: '21:30' },
];

export const MAX_GOALS = 3;
