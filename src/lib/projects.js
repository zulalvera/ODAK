import { getState } from './store.js';
import { DIGER, COLOR_SLOTS, MAX_PROJECTS } from './constants.js';

// Öncelik sırasıyla projeler + en sonda "Diğer"
export const allProjects = (s = getState()) => [...(s?.projects || []), DIGER];
export const projectById = (id, s = getState()) => allProjects(s).find((p) => p.id === id) || DIGER;
export const colorOf = (id, s) => projectById(id, s).color;
export const pvar = (id, s) => `var(--p-${colorOf(id, s)})`;

export function freeColor(projects) {
  const used = new Set(projects.map((p) => p.color));
  return COLOR_SLOTS.find((c) => !used.has(c)) || COLOR_SLOTS[projects.length % COLOR_SLOTS.length];
}
export const canAddProject = (projects) => projects.length < MAX_PROJECTS;
