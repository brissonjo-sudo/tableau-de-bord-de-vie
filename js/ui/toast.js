// Messages courts en bas de l'écran, avec action facultative (ex. « Annuler »).
import { h } from './dom.js';

export function toast(message, { action = null, onAction = null, duration = 6000 } = {}) {
  const zone = document.getElementById('toasts');
  let done = false;
  const remove = () => { if (!done) { done = true; el.remove(); } };
  const el = h('div', { class: 'toast', role: 'status' },
    h('p', { text: message }),
    action ? h('button', { type: 'button', text: action, on: { click: () => { remove(); onAction(); } } }) : null);
  zone.replaceChildren(el); // un seul message à la fois, pour ne rien masquer
  setTimeout(remove, duration);
  return remove;
}
