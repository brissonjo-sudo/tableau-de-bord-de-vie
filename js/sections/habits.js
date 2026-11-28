// Partie 7 : habitudes du jour, grille 7 ou 30 jours, série en cours.
import { h, clear, checkbox } from '../ui/dom.js';
import { openSheet, field } from '../ui/sheet.js';
import { addHabit, toggleHabit } from '../model.js';
import { lastNDays, streak, parseDay } from '../dates.js';

let range = 7;

function manageSheet(ctx) {
  const input = h('input', { type: 'text', maxlength: '500', placeholder: 'Ex. : marcher 20 min', 'aria-label': 'Nouvelle habitude' });
  const form = h('form', { class: 'ajout-rapide', on: { submit: (e) => {
    e.preventDefault();
    if (addHabit(ctx.state, input.value)) { ctx.commit(); manageSheet(ctx); }
  } } }, input, h('button', { type: 'submit', class: 'bouton', text: 'Ajouter' }));

  const active = ctx.state.habits.filter((x) => !x.archived);
  const archived = ctx.state.habits.filter((x) => x.archived);
  const setArchived = (hab, v) => { hab.archived = v; ctx.commit(); manageSheet(ctx); };

  openSheet('Mes habitudes', [
    form,
    active.map((hab) => h('div', { class: 'champ' },
      field('Nom', { value: hab.name, onInput: (v) => { if (v.trim()) { hab.name = v.slice(0, 500); ctx.commit(); } } }),
      h('button', { type: 'button', class: 'bouton-secondaire', text: 'Archiver (l\'historique est gardé)', on: { click: () => setArchived(hab, true) } }))),
    archived.length ? h('h3', { text: 'Archivées' }) : null,
    archived.map((hab) => h('div', { class: 'ligne' },
      h('span', { class: 'ligne-texte', text: hab.name }),
      h('button', { type: 'button', class: 'bouton-lien', text: 'Réactiver', on: { click: () => setArchived(hab, false) } }))),
  ], { focus: input });
}

function dayLabel(key) {
  return parseDay(key).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function render(ctx) {
  const today = ctx.today();
  const habits = ctx.state.habits.filter((x) => !x.archived);
  const zone = document.getElementById('zone-habitudes');
  if (!habits.length) {
    clear(zone,
      h('p', { class: 'vide-doux', text: 'Ajoute une habitude à suivre, par exemple marcher ou lire.' }),
      h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton-secondaire', text: 'Ajouter une habitude', on: { click: () => manageSheet(ctx) } })));
    return;
  }
  const days = lastNDays(today, range);
  clear(zone,
    habits.map((hab) => {
      const s = streak(hab.log, today);
      return h('div', { class: 'habitude' },
        h('div', { class: 'habitude-tete' },
          checkbox(Boolean(hab.log[today]), `${hab.name}, aujourd'hui`, () => { toggleHabit(ctx.state, hab.id, today); ctx.commit(); }),
          h('span', { class: 'ligne-texte' }, hab.name, s > 0 ? h('span', { class: 'serie', text: ` · Série en cours : ${s} jour${s > 1 ? 's' : ''}` }) : null)),
        h('div', { class: `jours${range === 30 ? ' trente' : ''}`, role: 'group', 'aria-label': `${hab.name}, ${range} derniers jours` },
          days.map((d) => h('button', {
            type: 'button', class: `jour${d === today ? ' aujourdhui' : ''}`, 'aria-pressed': String(Boolean(hab.log[d])),
            'aria-label': `${dayLabel(d)}${hab.log[d] ? ', fait' : ''}`, text: String(parseDay(d).getDate()),
            on: { click: () => { toggleHabit(ctx.state, hab.id, d); ctx.commit(); } },
          }))));
    }),
    h('div', { class: 'boutons' },
      h('button', { type: 'button', class: 'bouton-secondaire', text: range === 7 ? 'Voir 30 jours' : 'Voir 7 jours', on: { click: () => { range = range === 7 ? 30 : 7; render(ctx); } } }),
      h('button', { type: 'button', class: 'bouton-secondaire', text: 'Gérer mes habitudes', on: { click: () => manageSheet(ctx) } })));
}
