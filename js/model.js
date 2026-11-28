// Opérations sur l'état. Fonctions pures sur l'objet passé : aucune lecture du DOM ni du stockage.
import { newId } from './store.js';
import { dueGroup } from './dates.js';

export const MAX_PRIORITIES = 3;
const clean = (s) => String(s ?? '').trim().slice(0, 500);

// --- tâches ---

export function addTask(state, text, due = null) {
  const t = clean(text);
  if (!t) return null;
  const task = { id: newId(), text: t, due, done: false, doneAt: null, createdAt: Date.now() };
  state.tasks.push(task);
  return task;
}

export const findTask = (state, id) => state.tasks.find((t) => t.id === id) || null;

export function setTaskDone(state, id, done, now = Date.now()) {
  const t = findTask(state, id);
  if (!t) return;
  t.done = done;
  t.doneAt = done ? now : null;
  if (done) {
    state.priorities = state.priorities.filter((p) => p !== id);
    if (state.timer.taskId === id) state.timer.taskId = null;
  }
}

export function deleteTask(state, id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  state.priorities = state.priorities.filter((p) => p !== id);
  if (state.timer.taskId === id) state.timer.taskId = null;
}

// Tâches non faites, rangées par groupe d'échéance.
export function tasksByGroup(state, today) {
  const groups = { late: [], today: [], soon: [], inbox: [], later: [] };
  const open = state.tasks.filter((t) => !t.done);
  open.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.createdAt - b.createdAt);
  for (const t of open) groups[dueGroup(t.due, today)].push(t);
  return groups;
}

export function doneRecently(state, now = Date.now()) {
  const limit = now - 7 * 86400000;
  return state.tasks.filter((t) => t.done && (t.doneAt ?? 0) >= limit).sort((a, b) => b.doneAt - a.doneAt);
}

// --- priorités ---

// Renvoie { ok: true } ou { ok: false, reason: 'max' | 'already' | 'missing' }.
export function addPriority(state, id) {
  const t = findTask(state, id);
  if (!t || t.done) return { ok: false, reason: 'missing' };
  if (state.priorities.includes(id)) return { ok: false, reason: 'already' };
  if (state.priorities.length >= MAX_PRIORITIES) return { ok: false, reason: 'max' };
  state.priorities.push(id);
  return { ok: true };
}

export function replacePriority(state, oldId, newId_) {
  const i = state.priorities.indexOf(oldId);
  if (i < 0 || state.priorities.includes(newId_)) return;
  state.priorities[i] = newId_;
}

export function removePriority(state, id) {
  state.priorities = state.priorities.filter((p) => p !== id);
}

export function promote(state, id) {
  if (!state.priorities.includes(id)) return;
  state.priorities = [id, ...state.priorities.filter((p) => p !== id)];
}

export const priorityTasks = (state) => state.priorities.map((id) => findTask(state, id)).filter(Boolean);

// --- rendez-vous ---

export function addEvent(state, { day, time, title, place = '' }) {
  const t = clean(title);
  if (!t) return null;
  const ev = { id: newId(), day, time, title: t, place: clean(place) };
  state.events.push(ev);
  return ev;
}

export const eventsOn = (state, day) =>
  state.events.filter((e) => e.day === day).sort((a, b) => a.time.localeCompare(b.time));

// --- habitudes ---

export function addHabit(state, name) {
  const n = clean(name);
  if (!n) return null;
  const h = { id: newId(), name: n, archived: false, log: {} };
  state.habits.push(h);
  return h;
}

export function toggleHabit(state, id, day) {
  const h = state.habits.find((x) => x.id === id);
  if (!h) return;
  if (h.log[day]) delete h.log[day];
  else h.log[day] = true;
}

// --- objectifs ---

export function addGoal(state, domainId, title) {
  const t = clean(title);
  if (!t) return null;
  const g = { id: newId(), title: t, domainId, due: null, progress: 0, note: '' };
  state.goals.push(g);
  return g;
}

export function domainSummary(state, domainId) {
  const active = state.goals.filter((g) => g.domainId === domainId && g.progress < 100);
  const reached = state.goals.filter((g) => g.domainId === domainId && g.progress >= 100);
  const avg = active.length ? Math.round(active.reduce((s, g) => s + g.progress, 0) / active.length) : 0;
  return { active, reached, avg };
}

export function addDomain(state, name) {
  const n = clean(name);
  if (!n) return null;
  const dom = { id: newId(), name: n, color: 'perso' };
  state.domains.push(dom);
  return dom;
}

export function canDeleteDomain(state, id) {
  return !state.goals.some((g) => g.domainId === id);
}

// --- sauvegarde ---

export function needsBackupReminder(state, now = Date.now()) {
  const week = 7 * 86400000;
  const hasData = state.tasks.length + state.events.length + state.habits.length + state.goals.length > 0;
  if (!hasData) return false;
  const last = Math.max(state.lastBackupAt ?? 0, state.backupSnoozedAt ?? 0);
  return now - last > week;
}
