// Projeler öncelik sırasıyla (brief'teki sıra). Sıra = öncelik.
export const PROJECTS = [
  { id: 'davetiye', name: 'Davetiye', short: 'Davetiye' },
  { id: 'sosyal', name: 'Sosyal medya', short: 'Sosyal' },
  { id: 'alperen', name: 'Alperen', short: 'Alperen' },
  { id: 'nexus', name: 'Nexus', short: 'Nexus' },
  { id: 'diger', name: 'Diğer', short: 'Diğer' },
];
export const projectById = (id) => PROJECTS.find((p) => p.id === id) || PROJECTS[4];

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

export const DEFAULT_TEMPLATE = [
  { title: 'Davetiye', start: '13:00', end: '14:30', project: 'davetiye', done: '' },
  { title: 'İçerik çekimi', start: '15:00', end: '16:30', project: 'sosyal', done: '' },
  { title: 'Alperen + Nexus', start: '20:30', end: '22:00', project: 'alperen', done: '' },
];

export const DEFAULT_SETTINGS = {
  theme: 'auto', // auto | light | dark
  bedtime: '00:30',
  checkMin: 20,
  checkMax: 35,
  sound: true,
  vibrate: true,
  dayStartHour: 5, // gün 05:00'te döner: gece 03:00 hâlâ "bugün" sayılır
};
