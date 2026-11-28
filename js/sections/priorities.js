// Parties 2 et 3 : tâche n°1 en grand, priorités 2 et 3, bandeau « priorités d'hier ».
import { h, clear, icon, checkbox } from '../ui/dom.js';
import { openSheet, closeSheet } from '../ui/sheet.js';
import { priorityTasks, addPriority, replacePriority, promote, setTaskDone } from '../model.js';
import { formatShortDay } from '../dates.js';
import { startTimer } from './timer.js';

// Ajoute une priorité ; au-delà de 3, demande laquelle remplacer.
export function makePriority(ctx, id) {
  const r = addPriority(ctx.state, id);
  if (r.ok) { ctx.commit(); ctx.toast('Ajoutée à tes priorités.'); return; }
  if (r.reason === 'already') { ctx.toast('Déjà dans tes priorités.'); return; }
  if (r.reason !== 'max') return;
  const choices = priorityTasks(ctx.state).map((t) =>
    h('button', { type: 'button', class: 'bouton-secondaire', text: t.text, on: { click: () => {
      replacePriority(ctx.state, t.id, id); closeSheet(); ctx.commit(); ctx.toast('Priorité remplacée.');
    } } }));
  openSheet('3 priorités maximum', [
    h('p', { text: 'Laquelle remplacer ?' }),
    h('div', { class: 'choix-liste' }, choices),
  ]);
}

function dueLine(task, today) {
  return task.due ? h('p', { class: 'aide', text: `Échéance : ${formatShortDay(task.due, today)}` }) : null;
}

function finish(ctx, task, card) {
  card?.classList.add('fait');
  setTimeout(() => {
    // Annuler restaure tout l'état, donc aussi la place de la tâche dans les priorités.
    ctx.withUndo("Bravo, c'est fait.", () => setTaskDone(ctx.state, task.id, true));
  }, card ? 350 : 0);
}

function chooseFromTasks(ctx) {
  const open = ctx.state.tasks.filter((t) => !t.done && !ctx.state.priorities.includes(t.id));
  const body = open.length
    ? h('div', { class: 'choix-liste' }, open.slice(0, 30).map((t) =>
        h('button', { type: 'button', class: 'bouton-secondaire', text: t.text, on: { click: () => {
          addPriority(ctx.state, t.id); promote(ctx.state, t.id); closeSheet(); ctx.commit();
        } } })))
    : h('p', { class: 'vide-doux', text: 'Aucune tâche pour l\'instant. Note-en une avec le bouton +.' });
  openSheet('Choisir ma tâche n°1', body);
}

function yesterdayBanner(ctx) {
  if (!ctx.state.askKeepPriorities || !ctx.state.priorities.length) return null;
  const close = (keep) => {
    ctx.state.askKeepPriorities = false;
    if (!keep) ctx.state.priorities = [];
    ctx.commit();
  };
  return h('div', { class: 'bandeau-info', role: 'status' },
    h('p', { text: 'Tes priorités d\'hier sont toujours là. Les garder ?' }),
    h('button', { type: 'button', class: 'bouton', text: 'Garder', on: { click: () => close(true) } }),
    h('button', { type: 'button', class: 'bouton-secondaire', text: 'Vider', on: { click: () => close(false) } }));
}

export function render(ctx) {
  const today = ctx.today();
  const [first, ...rest] = priorityTasks(ctx.state);
  const zone = document.getElementById('zone-priorites');

  let card;
  if (first) {
    card = h('div', { class: 'carte carte-une' },
      h('p', { class: 'surtitre', text: "Aujourd'hui, l'essentiel" }),
      h('p', { class: 'tache-une', text: first.text }),
      dueLine(first, today),
      h('div', { class: 'boutons' },
        h('button', { type: 'button', class: 'bouton', on: { click: () => startTimer(ctx, first.id) } }, icon('play'), 'Je m\'y mets'),
        h('button', { type: 'button', class: 'bouton-secondaire', on: { click: () => finish(ctx, first, card) } }, icon('check'), 'Fait')));
  } else {
    card = h('div', { class: 'carte carte-une' },
      h('p', { class: 'vide', text: 'Quelle est la chose la plus importante aujourd\'hui ?' }),
      h('div', { class: 'boutons' },
        h('button', { type: 'button', class: 'bouton', text: 'Choisir dans mes tâches', on: { click: () => chooseFromTasks(ctx) } })));
  }

  const suite = rest.length
    ? h('div', { class: 'carte priorites-suite' },
        h('h2', { text: 'Ensuite' }),
        h('ul', { class: 'liste' }, rest.map((t) => h('li', { class: 'ligne' },
          checkbox(false, `Marquer « ${t.text} » comme fait`, () => finish(ctx, t, null)),
          h('span', { class: 'ligne-texte' }, t.text, t.due ? h('span', { class: 'secondaire', text: formatShortDay(t.due, today) }) : null),
          h('button', { type: 'button', class: 'bouton-lien', 'aria-label': `Passer « ${t.text} » en n°1`,
            on: { click: () => { promote(ctx.state, t.id); ctx.commit(); } } }, 'En n°1')))))
    : null;

  clear(zone, yesterdayBanner(ctx), card, suite);
}

