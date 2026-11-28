// Partie 4 : rendez-vous du jour, prochain rendez-vous surligné, aperçu de demain.
import { h, clear, icon } from '../ui/dom.js';
import { openSheet, closeSheet, field } from '../ui/sheet.js';
import { addEvent, eventsOn } from '../model.js';
import { addDays, minutesUntil, isDayKey, isTime } from '../dates.js';

let tomorrowOpen = false;

function inLabel(min) {
  if (min <= 0) return 'Maintenant';
  if (min < 60) return `Dans ${min} min`;
  return 'Dans 1 h';
}

function eventSheet(ctx, ev) {
  const isNew = !ev;
  const draft = ev ? { ...ev } : { day: ctx.today(), time: '', title: '', place: '' };
  const error = h('p', { class: 'erreur', role: 'alert' });
  const set = (k) => (v) => {
    draft[k] = v;
    if (!isNew && (k === 'title' ? v.trim() : k === 'day' ? isDayKey(v) : k === 'time' ? isTime(v) : true)) {
      Object.assign(ev, { [k]: k === 'place' || k === 'title' ? v.slice(0, 500) : v });
      ctx.commit();
    }
  };
  const body = [
    field('Titre', { value: draft.title, onInput: set('title'), attrs: { autofocus: isNew } }),
    field('Date', { type: 'date', value: draft.day, onInput: set('day') }),
    field('Heure', { type: 'time', value: draft.time, onInput: set('time') }),
    field('Lieu (facultatif)', { value: draft.place, onInput: set('place') }),
    error,
  ];
  if (isNew) {
    body.push(h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton', text: 'Ajouter le rendez-vous', on: { click: () => {
      if (!draft.title.trim()) { error.textContent = 'Donne un titre au rendez-vous.'; return; }
      if (!isDayKey(draft.day) || !isTime(draft.time)) { error.textContent = 'Choisis une date et une heure.'; return; }
      addEvent(ctx.state, draft); closeSheet(); ctx.commit(); ctx.toast('Rendez-vous ajouté.');
    } } })));
  } else {
    body.push(h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton-secondaire bouton-danger', text: 'Supprimer', on: { click: () => {
      closeSheet();
      ctx.withUndo('Rendez-vous supprimé.', () => { ctx.state.events = ctx.state.events.filter((e) => e.id !== ev.id); });
    } } })));
  }
  openSheet(isNew ? 'Nouveau rendez-vous' : 'Modifier le rendez-vous', body);
}

function row(ctx, ev, now, highlight) {
  const min = minutesUntil(ev.day, ev.time, now);
  const past = min < 0;
  return h('li', { class: `ligne${past ? ' passee' : ''}${highlight ? ' bientot' : ''}` },
    h('span', { class: 'heure-rdv', text: ev.time }),
    h('button', { type: 'button', class: 'ligne-texte', on: { click: () => eventSheet(ctx, ev) } },
      ev.title,
      highlight ? h('span', { class: 'secondaire' }, h('span', { class: 'etiquette bientot', text: inLabel(min) }), ev.place) : (ev.place ? h('span', { class: 'secondaire', text: ev.place }) : null)));
}

export function render(ctx) {
  const today = ctx.today();
  const now = new Date();
  const list = eventsOn(ctx.state, today);
  const next = list.find((e) => { const m = minutesUntil(e.day, e.time, now); return m >= 0 && m <= 60; });
  const tomorrow = eventsOn(ctx.state, addDays(today, 1));

  const tomorrowBlock = tomorrow.length ? (() => {
    const d = h('details', { class: 'groupe', open: tomorrowOpen },
      h('summary', {}, `Demain : ${tomorrow.length} rendez-vous`),
      h('ul', { class: 'liste' }, tomorrow.map((e) => row(ctx, e, now, false))));
    d.addEventListener('toggle', () => { tomorrowOpen = d.open; });
    return d;
  })() : null;

  clear(document.getElementById('zone-agenda'),
    list.length ? h('ul', { class: 'liste' }, list.map((e) => row(ctx, e, now, e === next)))
      : h('p', { class: 'vide-doux', text: 'Aucun rendez-vous aujourd\'hui.' }),
    tomorrowBlock,
    h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton-secondaire', on: { click: () => eventSheet(ctx, null) } }, icon('plus'), 'Ajouter un rendez-vous')));
}
