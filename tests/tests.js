import * as D from '../js/dates.js';
import * as S from '../js/store.js';
import * as M from '../js/model.js';

const results = [];
function test(name, fn) {
  try { fn(); results.push([name, true]); } catch (e) { results.push([`${name} — ${e.message}`, false]); }
}
function eq(a, b, msg = '') {
  const ja = JSON.stringify(a), jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg} attendu ${jb}, obtenu ${ja}`);
}
const memStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), keys: () => [...m.keys()] }; };

// --- dates ---
test('dayKey en heure locale, même à 23h59', () => eq(D.dayKey(new Date(2026, 10, 28, 23, 59)), '2026-11-28'));
test('addDays traverse les mois et années', () => { eq(D.addDays('2026-12-31', 1), '2027-01-01'); eq(D.addDays('2026-03-01', -1), '2026-02-28'); });
test('diffDays insensible au changement d\'heure', () => { eq(D.diffDays('2026-03-28', '2026-03-30'), 2); eq(D.diffDays('2026-10-24', '2026-10-26'), 2); });
test('groupes d\'échéance', () => {
  const t = '2026-11-28';
  eq(D.dueGroup(null, t), 'inbox'); eq(D.dueGroup('2026-11-27', t), 'late'); eq(D.dueGroup(t, t), 'today');
  eq(D.dueGroup('2026-12-01', t), 'soon'); eq(D.dueGroup('2026-12-02', t), 'later');
});
test('série d\'habitude', () => {
  const t = '2026-11-28';
  eq(D.streak({ '2026-11-28': true, '2026-11-27': true, '2026-11-25': true }, t), 2);
  eq(D.streak({ '2026-11-27': true, '2026-11-26': true }, t), 2, "aujourd'hui pas encore coché :");
  eq(D.streak({ '2026-11-26': true }, t), 0);
});
test('lastNDays', () => eq(D.lastNDays('2026-11-28', 3), ['2026-11-26', '2026-11-27', '2026-11-28']));
test('minutesUntil', () => eq(D.minutesUntil('2026-11-28', '10:30', new Date(2026, 10, 28, 10, 0)), 30));

// --- priorités ---
test('limite de 3 priorités', () => {
  const s = S.defaultState();
  const ids = ['a', 'b', 'c', 'd'].map((x) => M.addTask(s, x).id);
  ids.slice(0, 3).forEach((id) => eq(M.addPriority(s, id).ok, true));
  eq(M.addPriority(s, ids[3]), { ok: false, reason: 'max' });
  eq(s.priorities.length, 3);
});
test('passer en n°1 et tâche faite retirée des priorités', () => {
  const s = S.defaultState();
  const [a, b] = ['a', 'b'].map((x) => M.addTask(s, x).id);
  M.addPriority(s, a); M.addPriority(s, b); M.promote(s, b);
  eq(s.priorities, [b, a]);
  M.setTaskDone(s, b, true);
  eq(s.priorities, [a]);
});
test('tâche vide refusée', () => eq(M.addTask(S.defaultState(), '   '), null));

// --- stockage ---
test('export puis import identique', () => {
  const s = S.defaultState();
  M.addTask(s, 'Appeler le médecin', '2026-11-30');
  M.addEvent(s, { day: '2026-11-28', time: '14:00', title: 'Dentiste', place: 'Centre' });
  const h = M.addHabit(s, 'Marcher'); M.toggleHabit(s, h.id, '2026-11-28');
  M.addGoal(s, 'sante', 'Courir 5 km').progress = 40;
  const r = S.importJSON(S.exportJSON(s));
  eq(r.ok, true); eq(r.state, s);
});
test('import d\'un fichier quelconque refusé', () => {
  eq(S.importJSON('bonjour').ok, false);
  eq(S.importJSON('{"version":99}').ok, false);
  eq(S.importJSON('[1,2]').ok, false);
  const s = S.defaultState(); s.tasks = [{ id: 'x', text: 42 }];
  eq(S.importJSON(JSON.stringify(s)).ok, false);
});
test('import trop gros refusé', () => eq(S.importJSON('x'.repeat(S.MAX_IMPORT_BYTES + 1)).ok, false));
test('import : champs inconnus retirés', () => {
  const s = S.defaultState(); s.pirate = '<script>'; s.settings.theme = 'inconnu';
  const r = S.importJSON(JSON.stringify(s));
  eq(r.ok, true); eq('pirate' in r.state, false); eq(r.state.settings.theme, 'auto');
});
test('données illisibles mises de côté, pas écrasées', () => {
  const st = memStorage(); st.setItem(S.KEY, '{cassé');
  eq(S.load(st), S.defaultState());
  eq(st.keys().some((k) => k.startsWith(`${S.KEY}.illisible.`)), true);
});
test('save puis load', () => {
  const st = memStorage(); const s = S.defaultState(); M.addTask(s, 'x'); S.save(s, st);
  eq(S.load(st), s);
});

test('minuteur aberrant ignoré sans perdre les données', () => {
  const s = S.defaultState(); M.addTask(s, 'garder'); s.timer.remaining = -500; s.timer.endAt = 'x';
  const r = S.importJSON(JSON.stringify(s));
  eq(r.ok, true); eq(r.state.tasks.length, 1); eq(r.state.timer.remaining, null); eq(r.state.timer.endAt, null);
});

// --- changement de jour ---
test('changement de jour : bandeau priorités et purge des vieux rendez-vous', () => {
  const s = S.defaultState(); s.lastOpenedDay = '2026-11-27';
  M.addPriority(s, M.addTask(s, 'x').id);
  M.addEvent(s, { day: '2026-10-01', time: '09:00', title: 'vieux' });
  M.addEvent(s, { day: '2026-11-20', time: '09:00', title: 'récent' });
  eq(S.rollover(s, '2026-11-28'), true);
  eq(s.askKeepPriorities, true); eq(s.events.map((e) => e.title), ['récent']); eq(s.lastOpenedDay, '2026-11-28');
  eq(S.rollover(s, '2026-11-28'), false, 'second appel le même jour :');
});
test('rappel de sauvegarde après 7 jours', () => {
  const s = S.defaultState(); const now = Date.now();
  eq(M.needsBackupReminder(s, now), false, 'sans données :');
  M.addTask(s, 'x'); s.backupSnoozedAt = now - 8 * 86400000;
  eq(M.needsBackupReminder(s, now), true);
  s.lastBackupAt = now - 86400000;
  eq(M.needsBackupReminder(s, now), false);
});

const ok = results.filter((r) => r[1]).length;
const resume = document.getElementById('resume');
resume.textContent = `${ok} / ${results.length} tests réussis`;
resume.className = ok === results.length ? 'ok' : 'ko';
const ul = document.getElementById('liste');
for (const [name, pass] of results) {
  const li = document.createElement('li');
  li.className = pass ? 'ok' : 'ko';
  li.textContent = `${pass ? 'OK' : 'ÉCHEC'} — ${name}`;
  ul.append(li);
}
window.__testsResult = { ok, total: results.length };
