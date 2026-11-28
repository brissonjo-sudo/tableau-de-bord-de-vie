// Stockage : un seul objet JSON dans localStorage, validé à la lecture et à l'import.
import { isDayKey, isTime, addDays, diffDays } from './dates.js';

export const KEY = 'tdbv';
export const VERSION = 1;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_TEXT = 500;
const THEMES = ['calme', 'sombre', 'energique', 'auto'];
export const TIMER_CHOICES = [10, 15, 25, 45];

export function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function defaultState() {
  return {
    version: VERSION,
    tasks: [],
    priorities: [],
    events: [],
    habits: [],
    goals: [],
    domains: [
      { id: 'perso', name: 'Perso', color: 'perso' },
      { id: 'pro', name: 'Pro', color: 'pro' },
      { id: 'sante', name: 'Santé', color: 'sante' },
    ],
    settings: { theme: 'auto', city: null, timerMinutes: 25, onboarded: false },
    timer: { taskId: null, endAt: null, remaining: null, minutes: 25 },
    lastBackupAt: null,
    backupSnoozedAt: null,
    lastOpenedDay: null,
    askKeepPriorities: false,
  };
}

// --- validation : reconstruit un état propre, ou lève une Error au message lisible ---

function fail(msg) { throw new Error(msg); }
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, where, { optional = false } = {}) => {
  if (optional && (v === null || v === undefined || v === '')) return '';
  if (typeof v !== 'string') fail(`${where} : texte attendu.`);
  return v.slice(0, MAX_TEXT);
};
const day = (v, where) => {
  if (v === null || v === undefined || v === '') return null;
  if (!isDayKey(v)) fail(`${where} : date invalide.`);
  return v;
};
const num = (v, where, min, max) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail(`${where} : nombre invalide.`);
  return v;
};
// Valeur du minuteur : invalide = minuteur arrêté, sans rejeter le reste des données.
const positive = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const optNum = (v, where) => (v === null || v === undefined ? null : num(v, where, 0, 8.64e15));
const id = (v, where) => {
  if (typeof v !== 'string' || !/^[\w-]{1,40}$/.test(v)) fail(`${where} : identifiant invalide.`);
  return v;
};
const list = (v, where) => {
  if (!Array.isArray(v)) fail(`${where} : liste attendue.`);
  if (v.length > 20000) fail(`${where} : liste trop longue.`);
  return v;
};

export function sanitize(raw) {
  if (!isObj(raw)) fail("Ce fichier n'est pas une sauvegarde du tableau de bord.");
  if (raw.version !== VERSION) fail('Version de sauvegarde inconnue.');
  const d = defaultState();

  const tasks = list(raw.tasks, 'Tâches').map((t, i) => {
    if (!isObj(t)) fail(`Tâche ${i + 1} invalide.`);
    return {
      id: id(t.id, 'Tâche'), text: str(t.text, 'Tâche'), due: day(t.due, 'Échéance'),
      done: t.done === true, doneAt: optNum(t.doneAt, 'Tâche faite'), createdAt: optNum(t.createdAt, 'Tâche créée') ?? 0,
    };
  });
  const taskIds = new Set(tasks.filter((t) => !t.done).map((t) => t.id));
  const priorities = list(raw.priorities, 'Priorités').filter((p) => taskIds.has(p)).slice(0, 3);

  const events = list(raw.events, 'Rendez-vous').map((e) => {
    if (!isObj(e)) fail('Rendez-vous invalide.');
    if (!isDayKey(e.day) || !isTime(e.time)) fail('Rendez-vous : date ou heure invalide.');
    return { id: id(e.id, 'Rendez-vous'), day: e.day, time: e.time, title: str(e.title, 'Rendez-vous'), place: str(e.place, 'Lieu', { optional: true }) };
  });

  const habits = list(raw.habits, 'Habitudes').map((h) => {
    if (!isObj(h) || !isObj(h.log)) fail('Habitude invalide.');
    const log = {};
    for (const k of Object.keys(h.log)) if (isDayKey(k) && h.log[k] === true) log[k] = true;
    return { id: id(h.id, 'Habitude'), name: str(h.name, 'Habitude'), archived: h.archived === true, log };
  });

  const domains = list(raw.domains, 'Domaines').map((x) => {
    if (!isObj(x)) fail('Domaine invalide.');
    return { id: id(x.id, 'Domaine'), name: str(x.name, 'Domaine'), color: typeof x.color === 'string' ? x.color.slice(0, 20) : 'perso' };
  });
  const domainIds = new Set(domains.map((x) => x.id));

  const goals = list(raw.goals, 'Objectifs').map((g) => {
    if (!isObj(g)) fail('Objectif invalide.');
    if (!domainIds.has(g.domainId)) fail('Objectif rattaché à un domaine inconnu.');
    return {
      id: id(g.id, 'Objectif'), title: str(g.title, 'Objectif'), domainId: g.domainId, due: day(g.due, 'Échéance'),
      progress: Math.round(num(g.progress, 'Progression', 0, 100) / 10) * 10, note: str(g.note, 'Note', { optional: true }),
    };
  });

  const s = isObj(raw.settings) ? raw.settings : fail('Réglages manquants.');
  let city = null;
  if (isObj(s.city)) {
    city = { label: str(s.city.label, 'Ville'), lat: num(s.city.lat, 'Latitude', -90, 90), lon: num(s.city.lon, 'Longitude', -180, 180) };
  }
  const settings = {
    theme: THEMES.includes(s.theme) ? s.theme : d.settings.theme,
    city,
    timerMinutes: TIMER_CHOICES.includes(s.timerMinutes) ? s.timerMinutes : d.settings.timerMinutes,
    onboarded: s.onboarded === true,
  };

  const tm = isObj(raw.timer) ? raw.timer : d.timer;
  const timer = {
    taskId: typeof tm.taskId === 'string' && taskIds.has(tm.taskId) ? tm.taskId : null,
    endAt: positive(tm.endAt), remaining: positive(tm.remaining),
    minutes: TIMER_CHOICES.includes(tm.minutes) ? tm.minutes : settings.timerMinutes,
  };

  return {
    version: VERSION, tasks, priorities, events, habits, goals, domains, settings, timer,
    lastBackupAt: optNum(raw.lastBackupAt, 'Sauvegarde'), backupSnoozedAt: optNum(raw.backupSnoozedAt, 'Sauvegarde'),
    lastOpenedDay: day(raw.lastOpenedDay, 'Dernière ouverture'), askKeepPriorities: raw.askKeepPriorities === true,
  };
}

// --- lecture / écriture ---

export function load(storage = localStorage) {
  const text = storage.getItem(KEY);
  if (!text) return defaultState();
  try {
    return sanitize(JSON.parse(text));
  } catch (e) {
    // Données illisibles : on les met de côté au lieu de les écraser.
    storage.setItem(`${KEY}.illisible.${Date.now()}`, text);
    console.error('Données illisibles mises de côté :', e.message);
    return defaultState();
  }
}

export function save(state, storage = localStorage) {
  storage.setItem(KEY, JSON.stringify(state));
}

export function exportJSON(state) {
  return JSON.stringify(state, null, 2);
}

// Renvoie { ok: true, state } ou { ok: false, error } ; ne touche jamais au stockage.
export function importJSON(text) {
  if (typeof text !== 'string' || text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'Fichier trop gros (2 Mo maximum).' };
  let raw;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: "Ce fichier n'est pas une sauvegarde du tableau de bord." }; }
  try { return { ok: true, state: sanitize(raw) }; } catch (e) { return { ok: false, error: e.message }; }
}

// --- changement de jour ---

// Appelé à l'ouverture et au retour au premier plan. Renvoie true si l'état a changé.
export function rollover(state, today) {
  if (state.lastOpenedDay === today) return false;
  if (state.lastOpenedDay && diffDays(state.lastOpenedDay, today) > 0 && state.priorities.length > 0) {
    state.askKeepPriorities = true;
  }
  const limit = addDays(today, -30);
  state.events = state.events.filter((e) => e.day >= limit);
  state.lastOpenedDay = today;
  return true;
}
