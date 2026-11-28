// Fiche de modification qui monte du bas de l'écran, basée sur <dialog>.
import { h, clear } from './dom.js';

const dialog = () => document.getElementById('fiche');
let onCloseFn = null;

export function initSheet() {
  const d = dialog();
  document.getElementById('fiche-fermer').addEventListener('click', closeSheet);
  d.addEventListener('close', () => { const fn = onCloseFn; onCloseFn = null; if (fn) fn(); });
  // Toucher le fond grisé ferme la fiche.
  d.addEventListener('click', (e) => { if (e.target === d) closeSheet(); });
}

export function openSheet(title, body, { onClose = null, focus = null } = {}) {
  const d = dialog();
  if (d.open) { onCloseFn = null; d.close(); }
  document.getElementById('fiche-titre').textContent = title;
  clear(document.getElementById('fiche-corps'), body);
  onCloseFn = onClose;
  d.showModal();
  const target = focus || d.querySelector('[autofocus]');
  if (target) target.focus();
}

export function closeSheet() {
  const d = dialog();
  if (d.open) d.close();
}

let fieldCount = 0;

// Champ libellé. onInput reçoit la valeur à chaque frappe (enregistrement immédiat).
export function field(label, { type = 'text', value = '', onInput, attrs = {}, help = null } = {}) {
  const fid = `champ-${++fieldCount}`;
  const input = type === 'textarea'
    ? h('textarea', { id: fid, maxlength: '500', ...attrs })
    : h('input', { id: fid, type, maxlength: type === 'text' ? '500' : null, ...attrs });
  input.value = value ?? '';
  if (onInput) input.addEventListener('input', () => onInput(input.value));
  return h('div', { class: 'champ' }, h('label', { for: fid, text: label }), input, help ? h('p', { class: 'aide', text: help }) : null);
}

export function select(label, options, value, onChange) {
  const fid = `champ-${++fieldCount}`;
  const sel = h('select', { id: fid, on: { change: () => onChange(sel.value) } },
    options.map(([v, t]) => h('option', { value: v, text: t, selected: v === value })));
  return h('div', { class: 'champ' }, h('label', { for: fid, text: label }), sel);
}
