// Partie 5 : minuteur de concentration.
// On stocke l'heure de fin (et non un compteur) : le temps reste juste écran éteint ou appli en arrière-plan.
import { h, clear, icon } from '../ui/dom.js';
import { TIMER_CHOICES } from '../store.js';
import { findTask, priorityTasks } from '../model.js';
import { formatDuration } from '../dates.js';

let tick = null;
let wakeLock = null;
let audio = null;
let finishedMsg = false;
let onBreak = false;

const T = (ctx) => ctx.state.timer;

async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { /* refusé (batterie faible…) : le minuteur marche quand même */ }
}

function chime() {
  try {
    const t0 = audio.currentTime;
    [660, 880].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.35);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.35 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.6);
      o.connect(g).connect(audio.destination);
      o.start(t0 + i * 0.35);
      o.stop(t0 + i * 0.35 + 0.65);
    });
  } catch { /* pas de son : la vibration et le message suffisent */ }
}

function begin(ctx, ms) {
  // L'audio doit être préparé pendant un geste de l'utilisateur, sinon Chrome le bloque.
  try { audio = audio || new AudioContext(); audio.resume(); } catch { audio = null; }
  T(ctx).endAt = Date.now() + ms;
  T(ctx).remaining = null;
  finishedMsg = false;
  ctx.commit();
}

export function startTimer(ctx, taskId) {
  T(ctx).taskId = taskId;
  onBreak = false;
  begin(ctx, T(ctx).minutes * 60000);
  document.getElementById('minuteur').scrollIntoView({ block: 'center' });
}

function stop(ctx) {
  Object.assign(T(ctx), { endAt: null, remaining: null });
  onBreak = false;
  ctx.commit();
}

function finish(ctx, late) {
  Object.assign(T(ctx), { endAt: null, remaining: null });
  finishedMsg = !onBreak;
  onBreak = false;
  if (!late) {
    navigator.vibrate?.([300, 150, 300]);
    if (audio) chime();
  }
  ctx.commit();
}

function update(ctx) {
  const { endAt } = T(ctx);
  if (!endAt) return;
  const left = endAt - Date.now();
  if (left <= 0) { finish(ctx, left < -60000); return; }
  const el = document.getElementById('compteur');
  if (el) el.textContent = formatDuration(left);
}

export function mount(ctx) {
  update(ctx);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { update(ctx); if (T(ctx).endAt) keepAwake(true); }
  });
}

export function render(ctx) {
  const tm = T(ctx);
  const zone = document.getElementById('zone-minuteur');
  const task = findTask(ctx.state, tm.taskId) || priorityTasks(ctx.state)[0] || null;
  const label = onBreak ? 'Pause' : task ? task.text : 'Sans tâche choisie';
  const running = Boolean(tm.endAt);
  const paused = tm.remaining !== null;

  clearInterval(tick);
  tick = running ? setInterval(() => update(ctx), 1000) : null;
  keepAwake(running);

  if (running || paused) {
    const left = running ? tm.endAt - Date.now() : tm.remaining;
    clear(zone,
      h('p', { class: 'minuteur-tache', text: label }),
      h('p', { class: 'compteur', id: 'compteur', role: 'timer', 'aria-live': 'off', text: formatDuration(left) }),
      h('div', { class: 'boutons' },
        running
          ? h('button', { type: 'button', class: 'bouton', text: 'Pause', on: { click: () => { tm.remaining = Math.max(1000, tm.endAt - Date.now()); tm.endAt = null; ctx.commit(); } } })
          : h('button', { type: 'button', class: 'bouton', text: 'Reprendre', on: { click: () => begin(ctx, tm.remaining) } }),
        h('button', { type: 'button', class: 'bouton-secondaire', text: 'Arrêter', on: { click: () => stop(ctx) } })));
    return;
  }

  const durations = h('div', { class: 'choix-durees', role: 'group', 'aria-label': 'Durée' },
    TIMER_CHOICES.map((m) => h('button', {
      type: 'button', class: 'bouton-secondaire', 'aria-pressed': String(tm.minutes === m), text: `${m} min`,
      on: { click: () => { tm.minutes = m; ctx.commit(); } },
    })));

  clear(zone,
    finishedMsg ? h('div', { class: 'bandeau-info', role: 'status' },
      h('p', { text: 'Bravo. Pause de 5 min ?' }),
      h('button', { type: 'button', class: 'bouton', text: 'Oui', on: { click: () => { onBreak = true; begin(ctx, 5 * 60000); } } }),
      h('button', { type: 'button', class: 'bouton-secondaire', text: 'Non merci', on: { click: () => { finishedMsg = false; ctx.commit(); } } })) : null,
    h('p', { class: 'minuteur-tache', text: task ? `Sur : ${task.text}` : 'Choisis une priorité pour la suivre ici.' }),
    durations,
    h('div', { class: 'boutons' },
      h('button', { type: 'button', class: 'bouton', on: { click: () => startTimer(ctx, task ? task.id : null) } }, icon('play'), `Démarrer ${tm.minutes} min`)));
}
