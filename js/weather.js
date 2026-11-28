// Météo via Open-Meteo (gratuit, sans clé). Paramètres vérifiés sur open-meteo.com/en/docs le 2026-11-28.
// Seuls le nom de ville (recherche) et ses coordonnées quittent le téléphone.
import { h, clear, icon } from './ui/dom.js';
import { formatAgo } from './dates.js';

const CACHE_KEY = 'tdbv.meteo';
const MAX_AGE = 60 * 60 * 1000;
let inFlight = false;
let lastAttempt = 0; // évite de réessayer à chaque clic quand la météo échoue

const CODES = [
  [[0, 1], 'sun', 'Ensoleillé'], [[2], 'cloud', 'Éclaircies'], [[3], 'cloud', 'Couvert'],
  [[45, 48], 'fog', 'Brouillard'], [[51, 53, 55, 56, 57], 'rain', 'Bruine'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'rain', 'Pluie'], [[71, 73, 75, 77, 85, 86], 'snow', 'Neige'],
  [[95, 96, 97, 99], 'storm', 'Orage'],
];
const describe = (code) => CODES.find(([list]) => list.includes(code)) || [[], 'cloud', 'Météo'];

const finite = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function searchCity(name) {
  const q = String(name).trim().slice(0, 100);
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=fr&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Recherche impossible (${res.status})`);
  const data = await res.json();
  return (Array.isArray(data.results) ? data.results : [])
    .filter((r) => finite(r.latitude) !== null && finite(r.longitude) !== null && typeof r.name === 'string')
    .map((r) => ({
      label: [r.name, r.admin1, r.country].filter((x) => typeof x === 'string' && x).join(', ').slice(0, 120),
      lat: r.latitude, lon: r.longitude,
    }));
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch { return null; }
}

async function refresh(city, onDone) {
  if (inFlight || !navigator.onLine || Date.now() - lastAttempt < 5 * 60000) return;
  inFlight = true;
  lastAttempt = Date.now();
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}`
      + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      + '&timezone=auto&forecast_days=1';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Météo indisponible (${res.status})`);
    const d = await res.json();
    const data = {
      temp: finite(d.current?.temperature_2m), code: finite(d.current?.weather_code),
      max: finite(d.daily?.temperature_2m_max?.[0]), min: finite(d.daily?.temperature_2m_min?.[0]),
      rain: finite(d.daily?.precipitation_probability_max?.[0]),
    };
    if (data.temp === null) throw new Error('Réponse météo incomplète');
    localStorage.setItem(CACHE_KEY, JSON.stringify({ lat: city.lat, lon: city.lon, at: Date.now(), data }));
    onDone();
  } catch (e) {
    console.warn(e.message);
  } finally {
    inFlight = false;
  }
}

export function clearWeather() {
  localStorage.removeItem(CACHE_KEY);
  lastAttempt = 0;
}

export function render(ctx) {
  const zone = document.getElementById('meteo');
  const city = ctx.state.settings.city;
  if (!city) { clear(zone, h('span', { text: 'Météo indisponible' })); return; }

  const cache = readCache();
  const valid = cache && cache.lat === city.lat && cache.lon === city.lon && cache.data;
  const age = valid ? Date.now() - cache.at : Infinity;
  if (age > MAX_AGE) refresh(city, () => render(ctx));

  if (!valid) { clear(zone, h('span', { text: 'Météo indisponible' })); return; }
  const { temp, code, max, min, rain } = cache.data;
  const [, ico, label] = describe(code);
  const round = (v) => (v === null ? '–' : Math.round(v));
  clear(zone,
    icon(ico),
    h('div', {},
      h('span', { class: 'temp', text: `${round(temp)}°` }),
      h('span', { class: 'visuellement-cache', text: ` ${label}` }),
      h('small', { text: `${round(min)}° / ${round(max)}°${rain !== null ? ` · pluie ${rain} %` : ''}` }),
      age > MAX_AGE * 1.5 ? h('small', { text: formatAgo(age) }) : null));
}
