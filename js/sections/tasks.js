// Partie 6 : ajout rapide, tâches rangées par échéance, fiche de modification.
import { h, clear, icon, checkbox } from '../ui/dom.js';
import { openSheet, closeSheet, field } from '../ui/sheet.js';
import { addTask, findTask, setTaskDone, deleteTask, tasksByGroup, doneRecently } from '../model.js';
import { formatShortDay, isDayKey } from '../dates.js';
import { makePriority } from './priorities.js';

const GROUPS = [
  ['late', 'En retard', 'groupe-retard'],
  ['today', "Aujourd'hui", 'groupe-jour'],
  ['soon', 'Bientôt', ''],
  ['inbox', 'À trier', ''],
  ['later', 'Plus tard', ''],
];
const FOLD_AFTER = 5;
// Choix d'ouverture faits à la main, gardés entre deux affichages. Seul un écart à l'état par défaut est retenu.
const userChoice = new Map();

function foldable(key, defaultOpen, cls, summary, content) {
  const d = h('details', { class: `groupe ${cls}`, open: userChoice.has(key) ? userChoice.get(key) : defaultOpen }, h('summary', {}, summary), content);
  d.addEventListener('toggle', () => (d.open === defaultOpen ? userChoice.delete(key) : userChoice.set(key, d.open)));
  return d;
}

export function openTaskSheet(ctx, id) {
  const t = findTask(ctx.state, id);
  if (!t) return;
  const update = (k) => (v) => { t[k] = k === 'due' ? (isDayKey(v) ? v : null) : v.slice(0, 500); ctx.commit(); };
  openSheet('Modifier la tâche', [
    field('Tâche', { value: t.text, onInput: (v) => { if (v.trim()) update('text')(v); } }),
    field('Échéance', { type: 'date', value: t.due || '', onInput: update('due'), help: 'Laisse vide si pas de date.' }),
    h('div', { class: 'boutons' },
      t.done ? null : h('button', { type: 'button', class: 'bouton', on: { click: () => { closeSheet(); makePriority(ctx, t.id); } } }, icon('star'), 'Mettre en priorité'),
      h('button', { type: 'button', class: 'bouton-secondaire bouton-danger', text: 'Supprimer', on: { click: () => {
        closeSheet();
        ctx.withUndo('Tâche supprimée.', () => deleteTask(ctx.state, t.id));
      } } })),
  ]);
}

export function quickAddSheet(ctx) {
  const input = h('input', { type: 'text', maxlength: '500', placeholder: 'Tape ton idée', enterkeyhint: 'done', autofocus: true, 'aria-label': 'Nouvelle idée' });
  const form = h('form', { class: 'ajout-rapide', on: { submit: (e) => {
    e.preventDefault();
    if (addTask(ctx.state, input.value)) { closeSheet(); ctx.commit(); ctx.toast('Ajouté dans « À trier ».'); }
  } } }, input, h('button', { type: 'submit', class: 'bouton-icone', 'aria-label': 'Ajouter' }, icon('plus')));
  openSheet('Noter une idée', form, { focus: input });
}

function taskRow(ctx, t, today, group) {
  const tag = group === 'late' ? h('span', { class: 'etiquette retard', text: 'En retard' })
    : group === 'today' ? h('span', { class: 'etiquette jour', text: "Aujourd'hui" }) : null;
  const meta = [t.due && group !== 'today' ? formatShortDay(t.due, today) : '', ctx.state.priorities.includes(t.id) ? 'priorité' : ''].filter(Boolean).join(' · ');
  return h('li', { class: 'ligne' },
    checkbox(false, `Marquer « ${t.text} » comme fait`, () => {
      ctx.withUndo('Tâche faite.', () => setTaskDone(ctx.state, t.id, true));
    }),
    h('button', { type: 'button', class: 'ligne-texte', on: { click: () => openTaskSheet(ctx, t.id) } },
      t.text,
      (tag || meta) ? h('span', { class: 'secondaire' }, tag, meta) : null),
    h('button', { type: 'button', class: 'bouton-icone', 'aria-label': `Options pour « ${t.text} »`, on: { click: () => openTaskSheet(ctx, t.id) } }, icon('more')));
}

function doneSection(ctx) {
  const done = doneRecently(ctx.state);
  if (!done.length) return null;
  return foldable('done', false, '',
    ['Voir les tâches faites (7 derniers jours) ', h('span', { class: 'compte', text: `(${done.length})` })],
    h('ul', { class: 'liste' }, done.map((t) => h('li', { class: 'ligne passee' },
      checkbox(true, `Remettre « ${t.text} » à faire`, () => { setTaskDone(ctx.state, t.id, false); ctx.commit(); }),
      h('span', { class: 'ligne-texte', text: t.text })))));
}

export function mount(ctx) {
  const form = document.getElementById('ajout-rapide');
  const input = document.getElementById('champ-ajout');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (addTask(ctx.state, input.value)) { input.value = ''; ctx.commit(); ctx.toast('Ajouté dans « À trier ».', { duration: 2500 }); }
  });
  document.getElementById('bouton-plus').addEventListener('click', () => quickAddSheet(ctx));
}

export function render(ctx) {
  const today = ctx.today();
  const groups = tasksByGroup(ctx.state, today);
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);
  const blocks = GROUPS.filter(([k]) => groups[k].length).map(([k, label, cls]) => {
    const list = groups[k];
    return foldable(k, list.length <= FOLD_AFTER, cls,
      [label, h('span', { class: 'compte', text: `(${list.length})` })],
      h('ul', { class: 'liste' }, list.map((t) => taskRow(ctx, t, today, k))));
  });
  clear(document.getElementById('zone-taches'),
    total ? blocks : h('p', { class: 'vide-doux', text: 'Rien à faire pour l\'instant. Note une idée ci-dessus.' }),
    doneSection(ctx));
}
