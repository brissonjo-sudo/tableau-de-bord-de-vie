// Partie 1 : bandeau date, heure et météo.
import { formatLongDate, formatTime } from '../dates.js';
import * as weather from '../weather.js';

export function render(ctx) {
  const now = new Date();
  document.getElementById('date').textContent = formatLongDate(now);
  document.getElementById('heure').textContent = formatTime(now);
  weather.render(ctx);
}
