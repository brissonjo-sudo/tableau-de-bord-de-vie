// Partie 9 : réglages, accueil, sauvegarde et rappel de sauvegarde.
import { h, clear } from '../ui/dom.js';
import { openSheet, closeSheet } from '../ui/sheet.js';
import { defaultState, exportJSON, importJSON, KEY, TIMER_CHOICES, MAX_IMPORT_BYTES } from '../store.js';
import { addDomain, canDeleteDomain, needsBackupReminder } from '../model.js';
import { dayKey } from '../dates.js';
import { searchCity, clearWeather } from '../weather.js';

const THEMES = [['calme', 'Calme'], ['sombre', 'Sombre'], ['energique', 'Énergique'], ['auto', 'Auto (suit le téléphone)']];

function choiceGroup(label, options, current, onPick) {
  return h('div', { class: 'champ' },
    h('span', { class: 'libelle', text: label }),
    h('div', { class: 'choix-durees', role: 'group', 'aria-label': label },
      options.map(([v, t]) => h('button', {
        type: 'button', class: 'bouton-secondaire', 'aria-pressed': String(v === current), text: t, on: { click: () => onPick(v) },
      }))));
}

function cityPicker(ctx, onPicked) {
  const results = h('div', { class: 'choix-liste', 'aria-live': 'polite' });
  const current = ctx.state.settings.city;
  const input = h('input', { type: 'text', maxlength: '100', placeholder: 'Ex. : Lyon', 'aria-label': 'Ville' });
  const form = h('form', { class: 'ajout-rapide', on: { submit: async (e) => {
    e.preventDefault();
    clear(results, h('p', { class: 'aide', text: 'Recherche…' }));
    try {
      const list = await searchCity(input.value);
      clear(results, list.length
        ? list.map((c) => h('button', { type: 'button', class: 'bouton-secondaire', text: c.label, on: { click: () => {
          ctx.state.settings.city = c; clearWeather(); ctx.commit(); onPicked();
        } } }))
        : h('p', { class: 'aide', text: 'Aucune ville trouvée.' }));
    } catch {
      clear(results, h('p', { class: 'erreur', text: 'Recherche impossible sans réseau. Réessaie plus tard.' }));
    }
  } } }, input, h('button', { type: 'submit', class: 'bouton', text: 'Chercher' }));
  return h('div', { class: 'champ' },
    h('span', { class: 'libelle', text: 'Ville pour la météo' }),
    current ? h('p', { class: 'aide' }, `Actuelle : ${current.label} `,
      h('button', { type: 'button', class: 'bouton-lien', text: 'Retirer', on: { click: () => {
        ctx.state.settings.city = null; clearWeather(); ctx.commit(); onPicked();
      } } })) : null,
    form, results,
    h('p', { class: 'aide', text: 'Données météo : Open-Meteo.com (licence CC BY 4.0).' }));
}

function download(ctx) {
  const blob = new Blob([exportJSON(ctx.state)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `sauvegarde-tableau-de-bord-${dayKey()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  ctx.state.lastBackupAt = Date.now();
  ctx.commit();
  ctx.toast('Sauvegarde téléchargée (dossier Téléchargements).');
}

function restore(ctx, file, error) {
  if (!file) return;
  if (file.size > MAX_IMPORT_BYTES) { error.textContent = 'Fichier trop gros (2 Mo maximum).'; return; }
  file.text().then((text) => {
    const r = importJSON(text);
    if (!r.ok) { error.textContent = `Fichier refusé : ${r.error} Tes données n'ont pas changé.`; return; }
    localStorage.setItem(`${KEY}.avant-restauration`, JSON.stringify(ctx.state));
    closeSheet();
    ctx.withUndo('Sauvegarde restaurée.', () => ctx.replaceState(r.state));
  }, () => { error.textContent = 'Lecture du fichier impossible.'; });
}

function eraseBlock(ctx) {
  const zone = h('div', { class: 'champ' });
  const step1 = () => clear(zone,
    h('button', { type: 'button', class: 'bouton-secondaire bouton-danger', text: 'Tout effacer', on: { click: step2 } }));
  const step2 = () => clear(zone,
    h('p', { class: 'erreur', text: 'Toutes tes tâches, rendez-vous, habitudes et objectifs seront effacés.' }),
    h('div', { class: 'boutons' },
      h('button', { type: 'button', class: 'bouton-secondaire bouton-danger', text: 'Oui, tout effacer', on: { click: () => {
        closeSheet();
        const fresh = defaultState();
        fresh.settings.onboarded = true;
        fresh.backupSnoozedAt = Date.now();
        ctx.withUndo('Tout a été effacé.', () => ctx.replaceState(fresh));
      } } }),
      h('button', { type: 'button', class: 'bouton-secondaire', text: 'Non, garder', on: { click: step1 } })));
  step1();
  return zone;
}

function domainsBlock(ctx, reopen) {
  const input = h('input', { type: 'text', maxlength: '60', placeholder: 'Nouveau domaine', 'aria-label': 'Nouveau domaine' });
  return h('div', { class: 'champ' },
    h('span', { class: 'libelle', text: 'Domaines des objectifs' }),
    ctx.state.domains.map((d) => h('div', { class: 'ajout-rapide' },
      h('input', { type: 'text', maxlength: '60', value: d.name, 'aria-label': `Nom du domaine ${d.name}`, on: { input: (e) => {
        if (e.target.value.trim()) { d.name = e.target.value.slice(0, 60); ctx.commit(); }
      } } }),
      canDeleteDomain(ctx.state, d.id) && ctx.state.domains.length > 1
        ? h('button', { type: 'button', class: 'bouton-secondaire', text: 'Supprimer', on: { click: () => {
          ctx.state.domains = ctx.state.domains.filter((x) => x.id !== d.id); ctx.commit(); reopen();
        } } })
        : null)),
    h('form', { class: 'ajout-rapide', on: { submit: (e) => {
      e.preventDefault();
      if (addDomain(ctx.state, input.value)) { ctx.commit(); reopen(); }
    } } }, input, h('button', { type: 'submit', class: 'bouton', text: 'Ajouter' })),
    h('p', { class: 'aide', text: "Un domaine ne peut être supprimé que s'il ne contient aucun objectif." }));
}

export function openSettings(ctx) {
  const s = ctx.state.settings;
  const reopen = () => openSettings(ctx);
  const error = h('p', { class: 'erreur', role: 'alert' });
  const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'visuellement-cache', id: 'fichier-restauration',
    on: { change: (e) => restore(ctx, e.target.files[0], error) } });
  openSheet('Réglages', [
    choiceGroup('Thème', THEMES, s.theme, (v) => { s.theme = v; ctx.commit(); reopen(); }),
    cityPicker(ctx, reopen),
    choiceGroup('Durée du minuteur par défaut', TIMER_CHOICES.map((m) => [m, `${m} min`]), s.timerMinutes, (v) => {
      s.timerMinutes = v;
      if (!ctx.state.timer.endAt) ctx.state.timer.minutes = v;
      ctx.commit(); reopen();
    }),
    domainsBlock(ctx, reopen),
    h('div', { class: 'champ' },
      h('span', { class: 'libelle', text: 'Sauvegarde' }),
      h('p', { class: 'aide', text: ctx.state.lastBackupAt
        ? `Dernière sauvegarde : ${new Date(ctx.state.lastBackupAt).toLocaleDateString('fr-FR')}.`
        : "Aucune sauvegarde pour l'instant. Tes données sont seulement dans ce téléphone." }),
      h('div', { class: 'boutons' },
        h('button', { type: 'button', class: 'bouton', text: 'Télécharger une sauvegarde', on: { click: () => download(ctx) } }),
        h('label', { for: 'fichier-restauration', class: 'bouton-secondaire', text: 'Restaurer une sauvegarde' }),
        file),
      error),
    eraseBlock(ctx),
  ]);
}

function welcome(ctx) {
  const s = ctx.state.settings;
  const again = () => welcome(ctx);
  openSheet('Bienvenue', [
    h('p', { text: "Deux réglages rapides, tous facultatifs. Tu pourras les changer plus tard avec l'engrenage." }),
    choiceGroup('Thème', THEMES, s.theme, (v) => { s.theme = v; ctx.commit(); again(); }),
    cityPicker(ctx, again),
    h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton', text: "C'est parti", on: { click: closeSheet } })),
  ], { onClose: () => { s.onboarded = true; ctx.commit(); } });
}

export function mount(ctx) {
  document.getElementById('ouvrir-reglages').addEventListener('click', () => openSettings(ctx));
  if (!ctx.state.settings.onboarded) setTimeout(() => welcome(ctx), 300);
}

export function render(ctx) {
  const zone = document.getElementById('bandeaux');
  if (!needsBackupReminder(ctx.state)) { clear(zone); return; }
  clear(zone, h('div', { class: 'bandeau-info', role: 'status' },
    h('p', { text: 'Ta dernière sauvegarde date de plus de 7 jours.' }),
    h('button', { type: 'button', class: 'bouton', text: 'Faire une sauvegarde', on: { click: () => download(ctx) } }),
    h('button', { type: 'button', class: 'bouton-secondaire', text: 'Plus tard', on: { click: () => { ctx.state.backupSnoozedAt = Date.now(); ctx.commit(); } } })));
}
