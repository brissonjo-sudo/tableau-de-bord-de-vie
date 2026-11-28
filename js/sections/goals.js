// Partie 8 : objectifs par domaine, repliés par défaut, progression au curseur.
import { h, clear, icon } from '../ui/dom.js';
import { openSheet, closeSheet, field, select } from '../ui/sheet.js';
import { addGoal, domainSummary } from '../model.js';
import { formatShortDay, isDayKey } from '../dates.js';

const opened = new Set();

function goalSheet(ctx, g) {
  const pct = h('output', { text: `${g.progress} %` });
  const range = h('input', { type: 'range', min: '0', max: '100', step: '10', value: String(g.progress), 'aria-label': 'Progression' });
  range.addEventListener('input', () => { g.progress = Number(range.value); pct.textContent = `${g.progress} %`; ctx.commit(); });
  openSheet('Objectif', [
    field('Titre', { value: g.title, onInput: (v) => { if (v.trim()) { g.title = v.slice(0, 500); ctx.commit(); } } }),
    h('div', { class: 'champ' }, h('span', { class: 'libelle' }, 'Progression : ', pct), range),
    field('Échéance (facultatif)', { type: 'date', value: g.due || '', onInput: (v) => { g.due = isDayKey(v) ? v : null; ctx.commit(); } }),
    select('Domaine', ctx.state.domains.map((d) => [d.id, d.name]), g.domainId, (v) => { g.domainId = v; opened.add(v); ctx.commit(); }),
    field('Note (facultatif)', { type: 'textarea', value: g.note, onInput: (v) => { g.note = v.slice(0, 500); ctx.commit(); } }),
    h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton-secondaire bouton-danger', text: 'Supprimer', on: { click: () => {
      closeSheet();
      ctx.withUndo('Objectif supprimé.', () => { ctx.state.goals = ctx.state.goals.filter((x) => x.id !== g.id); });
    } } })),
  ]);
}

function newGoalSheet(ctx, domainId) {
  const input = h('input', { type: 'text', maxlength: '500', placeholder: 'Ex. : courir 5 km', 'aria-label': 'Titre de l\'objectif' });
  const form = h('form', { class: 'ajout-rapide', on: { submit: (e) => {
    e.preventDefault();
    const g = addGoal(ctx.state, domainId, input.value);
    if (g) { opened.add(domainId); ctx.commit(); goalSheet(ctx, g); }
  } } }, input, h('button', { type: 'submit', class: 'bouton', text: 'Créer' }));
  openSheet('Nouvel objectif', form, { focus: input });
}

function goalRow(ctx, g, today) {
  return h('li', { class: 'ligne' },
    h('button', { type: 'button', class: 'ligne-texte', on: { click: () => goalSheet(ctx, g) } },
      g.title,
      h('span', { class: 'secondaire', text: `${g.progress} %${g.due ? ` · échéance ${formatShortDay(g.due, today)}` : ''}` }),
      h('span', { class: 'barre-progres', 'aria-hidden': 'true' }, h('span', { style: { width: `${g.progress}%` } }))));
}

function details(key, summary, content, extraClass = '') {
  const d = h('details', { class: `groupe ${extraClass}`, open: opened.has(key) }, h('summary', {}, summary), content);
  d.addEventListener('toggle', () => (d.open ? opened.add(key) : opened.delete(key)));
  return d;
}

export function render(ctx) {
  const today = ctx.today();
  clear(document.getElementById('zone-objectifs'),
    ctx.state.domains.map((dom) => {
      const { active, reached, avg } = domainSummary(ctx.state, dom.id);
      const resume = [
        active.length ? `${active.length} objectif${active.length > 1 ? 's' : ''}, ${avg} % en moyenne` : 'aucun objectif en cours',
        reached.length ? `${reached.length} atteint${reached.length > 1 ? 's' : ''}` : '',
      ].filter(Boolean).join(' · ');
      return details(dom.id,
        [h('span', { class: `pastille ${dom.color}`, 'aria-hidden': 'true' }), dom.name, h('span', { class: 'compte', text: `— ${resume}` })],
        [
          active.length ? h('ul', { class: 'liste' }, active.map((g) => goalRow(ctx, g, today))) : null,
          reached.length ? details(`${dom.id}:atteints`, ['Atteints ', h('span', { class: 'compte', text: `(${reached.length})` })],
            h('ul', { class: 'liste' }, reached.map((g) => goalRow(ctx, g, today)))) : null,
          h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton-secondaire', on: { click: () => newGoalSheet(ctx, dom.id) } }, icon('plus'), 'Nouvel objectif')),
        ]);
    }));
}
