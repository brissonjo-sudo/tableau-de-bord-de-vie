// Démarrage : charge l'état, assemble les parties, enregistre à chaque changement.
import { load, save, rollover } from './store.js';
import { dayKey } from './dates.js';
import { hydrateIcons } from './ui/dom.js';
import { initSheet } from './ui/sheet.js';
import { toast } from './ui/toast.js';
import * as header from './sections/header.js';
import * as priorities from './sections/priorities.js';
import * as agenda from './sections/agenda.js';
import * as timer from './sections/timer.js';
import * as tasks from './sections/tasks.js';
import * as habits from './sections/habits.js';
import * as goals from './sections/goals.js';
import * as settings from './sections/settings.js';

const sections = [header, priorities, agenda, timer, tasks, habits, goals, settings];

const ctx = {
  state: load(),
  today: () => dayKey(),
  toast,
  commit() {
    try {
      save(ctx.state);
    } catch (e) {
      toast("Impossible d'enregistrer : mémoire du téléphone pleine ?", { duration: 10000 });
      console.error(e);
    }
    renderAll();
  },
  // Applique une modification destructive en proposant « Annuler » pendant 6 s.
  withUndo(message, mutate) {
    const snapshot = JSON.stringify(ctx.state);
    mutate();
    ctx.commit();
    toast(message, {
      action: 'Annuler',
      onAction: () => { replaceState(JSON.parse(snapshot)); ctx.commit(); },
    });
  },
  replaceState: (next) => replaceState(next),
};

function replaceState(next) {
  for (const k of Object.keys(ctx.state)) delete ctx.state[k];
  Object.assign(ctx.state, next);
}

function renderAll() {
  document.documentElement.dataset.theme = ctx.state.settings.theme;
  for (const s of sections) s.render?.(ctx);
}

function checkDay() {
  if (rollover(ctx.state, ctx.today())) ctx.commit();
}

function start() {
  hydrateIcons();
  initSheet();
  if (!ctx.state.lastBackupAt && !ctx.state.backupSnoozedAt) ctx.state.backupSnoozedAt = Date.now();
  rollover(ctx.state, ctx.today());
  for (const s of sections) s.mount?.(ctx);
  ctx.commit();

  // Horloge, « dans 40 min » et minuit : vérifiés toutes les 30 s et au retour dans l'appli.
  setInterval(() => { checkDay(); header.render(ctx); agenda.render(ctx); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { checkDay(); renderAll(); }
  });

  navigator.storage?.persist?.().catch(() => {});
  // En développement local, pas de cache hors ligne (sauf ?sw) pour voir chaque modification tout de suite.
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('sw');
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !local) {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Hors ligne indisponible :', e.message));
  }
}

start();
