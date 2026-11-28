// Calculs de dates en heure locale. Un « jour » est une clé 'AAAA-MM-JJ'.
// Jamais toISOString() pour un jour : il passe en UTC et décale la date la nuit.

const pad = (n) => String(n).padStart(2, '0');

export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isDayKey(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

// Nombre de jours de a vers b (b - a), insensible aux changements d'heure.
export function diffDays(a, b) {
  const toUtc = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}

// Groupe d'affichage d'une tâche selon son échéance.
export function dueGroup(due, today) {
  if (!due) return 'inbox';
  const d = diffDays(today, due);
  if (d < 0) return 'late';
  if (d === 0) return 'today';
  if (d <= 3) return 'soon';
  return 'later';
}

// Liste des n derniers jours, du plus ancien au plus récent (aujourd'hui inclus).
export function lastNDays(today, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
  return out;
}

// Série en cours : jours consécutifs cochés jusqu'à aujourd'hui.
// Si aujourd'hui n'est pas encore coché, la série d'hier compte toujours (rien n'est « perdu » avant minuit).
export function streak(log, today) {
  let day = log[today] ? today : addDays(today, -1);
  let count = 0;
  while (log[day]) { count++; day = addDays(day, -1); }
  return count;
}

export function isTime(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

// Minutes entre maintenant et un rendez-vous (négatif s'il est passé).
export function minutesUntil(day, time, now = new Date()) {
  const [h, m] = time.split(':').map(Number);
  const t = parseDay(day);
  t.setHours(h, m, 0, 0);
  return Math.round((t - now) / 60000);
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatShortDay(key, today) {
  const d = diffDays(today, key);
  if (d === 0) return "aujourd'hui";
  if (d === 1) return 'demain';
  if (d === -1) return 'hier';
  return parseDay(key).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTime(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDuration(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

export function formatAgo(ms) {
  const min = Math.round(ms / 60000);
  if (min < 60) return `il y a ${min} min`;
  return `il y a ${Math.round(min / 60)} h`;
}
