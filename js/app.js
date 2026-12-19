// Einstieg: Routing, Navigation, Ereignisse (Event-Delegation).
import * as store from './store.js';
import { toast } from './ui.js';
import * as heute from './views/heute.js';
import * as fitness from './views/fitness.js';
import * as training from './views/training.js';
import * as pool from './views/pool.js';
import * as fortschritt from './views/fortschritt.js';
import * as essen from './views/essen.js';
import * as haushalt from './views/haushalt.js';
import * as einkauf from './views/einkauf.js';
import * as orga from './views/orga.js';
import * as einstellungen from './views/einstellungen.js';

const ROUTEN = {
  heute: heute.viewHeute,
  fitness: fitness.viewFitness,
  training: training.viewTraining,
  uebungen: pool.viewUebungen,
  uebung: pool.viewUebung,
  fortschritt: fortschritt.viewFortschritt,
  essen: essen.viewEssen,
  haushalt: haushalt.viewHaushalt,
  einkauf: einkauf.viewEinkauf,
  orga: orga.viewOrga,
  einstellungen: einstellungen.viewEinstellungen,
};

// Navigation unten: Route, Beschriftung, Farbe, zugehöriger Tab
const NAV = [
  { id: 'heute', label: 'HEUTE', farbe: '#E8F0FF', tab: 'heute' },
  { id: 'fitness', label: 'FITNESS', farbe: '#FF7A3D', tab: 'fitness' },
  { id: 'haushalt', label: 'HAUSHALT', farbe: '#2DD4BF', tab: 'haushalt' },
  { id: 'einkauf', label: 'EINKAUF', farbe: '#A78BFA', tab: 'einkauf' },
  { id: 'orga', label: 'ORGA', farbe: '#60A5FA', tab: 'orga' },
];

const FITNESS_MODULE = [fitness, training, pool, fortschritt, essen];
const FITNESS_ROUTEN = new Set(['fitness', 'training', 'uebungen', 'uebung', 'fortschritt', 'essen']);
const AKTIONEN = Object.assign({}, ...FITNESS_MODULE.map((m) => m.aktionen), haushalt.aktionen, einkauf.aktionen, orga.aktionen, einstellungen.aktionen);
const FORMULARE = Object.assign({}, ...FITNESS_MODULE.map((m) => m.formulare), haushalt.formulare, einkauf.formulare, orga.formulare, einstellungen.formulare);

const view = document.getElementById('view');
const nav = document.getElementById('nav');

// Route aus der Adresse, z. B. #/uebung/kniebeuge → { r: 'uebung', param: 'kniebeuge' }
function aktuelleRoute() {
  const [r, ...rest] = (location.hash.replace(/^#\//, '') || 'heute').split('/');
  const param = decodeURIComponent(rest.join('/'));
  return ROUTEN[r] ? { r, param } : { r: 'heute', param: '' };
}

function zeichneNav(tab) {
  nav.innerHTML = NAV.map(
    (n) => `<a href="#/${n.id}" class="${n.tab === tab ? 'on' : ''}" style="--c:${n.farbe}" ${n.tab === tab ? 'aria-current="page"' : ''}>${n.label}</a>`
  ).join('');
}

function zeichne() {
  const { r, param } = aktuelleRoute();
  const schluessel = param ? `${r}/${param}` : r;
  const merke = view.scrollTop;
  const gleicheRoute = view.dataset.route === schluessel;
  view.innerHTML = ROUTEN[r](param);
  view.dataset.route = schluessel;
  if (gleicheRoute) view.scrollTop = merke;
  else view.scrollTop = 0;
  const tab = FITNESS_ROUTEN.has(r) ? 'fitness' : NAV.find((n) => n.id === r)?.tab || '';
  zeichneNav(tab);
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = AKTIONEN[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  try {
    await fn(el, e);
  } catch (err) {
    toast(err.message || 'Da ist etwas schiefgelaufen', true);
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = AKTIONEN[el.dataset.change];
  if (!fn) return;
  try {
    await fn(el, e);
  } catch (err) {
    toast(err.message || 'Fehler beim Speichern', true);
  }
});

document.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const fn = FORMULARE[form.dataset.form];
  if (!fn) return;
  try {
    await fn(form);
  } catch (err) {
    toast(err.message || 'Fehler beim Speichern', true);
  }
});

window.addEventListener('hashchange', zeichne);

// Uhren im Training (Dauer seit Start, Pause-Countdown) laufen ohne neues Zeichnen der Seite
function zeit(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(() => {
  const jetzt = Date.now();
  document.querySelectorAll('[data-uhr]').forEach((el) => {
    if (el.dataset.uhr === 'seit') el.textContent = zeit(jetzt - Number(el.dataset.start));
    if (el.dataset.uhr === 'pause') {
      const rest = Number(el.dataset.bis) - jetzt;
      el.textContent = rest > 0 ? `Pause ${zeit(rest)}` : Number(el.dataset.bis) ? 'Pause vorbei' : 'Pause –';
      el.classList.toggle('laeuft', rest > 0);
    }
  });
}, 1000);
store.beobachten(zeichne);

async function start() {
  try {
    await store.init();
  } catch (err) {
    toast(`Google Sheets nicht erreichbar, lokale Kopie wird genutzt: ${err.message}`, true);
  }
  zeichne();
  try {
    await pool.uebungenAuffrischen();
  } catch (err) {
    toast(`Übungsfotos konnten nicht gespeichert werden: ${err.message}`, true);
  }
}

start();
