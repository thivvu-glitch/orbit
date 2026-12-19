// Einstieg: Routing, Navigation, Ereignisse (Event-Delegation).
import * as store from './store.js';
import { toast } from './ui.js';
import * as heute from './views/heute.js';
import * as fitness from './views/fitness.js';
import * as haushalt from './views/haushalt.js';
import * as einkauf from './views/einkauf.js';
import * as orga from './views/orga.js';
import * as einstellungen from './views/einstellungen.js';

const ROUTEN = {
  heute: heute.viewHeute,
  fitness: fitness.viewFitness,
  uebungen: fitness.viewUebungen,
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

const AKTIONEN = Object.assign({}, fitness.aktionen, haushalt.aktionen, einkauf.aktionen, orga.aktionen, einstellungen.aktionen);
const FORMULARE = Object.assign({}, fitness.formulare, haushalt.formulare, einkauf.formulare, orga.formulare, einstellungen.formulare);

const view = document.getElementById('view');
const nav = document.getElementById('nav');

function aktuelleRoute() {
  const r = location.hash.replace(/^#\//, '') || 'heute';
  return ROUTEN[r] ? r : 'heute';
}

function zeichneNav(tab) {
  nav.innerHTML = NAV.map(
    (n) => `<a href="#/${n.id}" class="${n.tab === tab ? 'on' : ''}" style="--c:${n.farbe}" ${n.tab === tab ? 'aria-current="page"' : ''}>${n.label}</a>`
  ).join('');
}

function zeichne() {
  const r = aktuelleRoute();
  const merke = view.scrollTop;
  const gleicheRoute = view.dataset.route === r;
  view.innerHTML = ROUTEN[r]();
  view.dataset.route = r;
  if (gleicheRoute) view.scrollTop = merke;
  else view.scrollTop = 0;
  const tab = NAV.find((n) => n.id === r)?.tab || (r === 'uebungen' ? 'fitness' : '');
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
store.beobachten(zeichne);

async function start() {
  try {
    await store.init();
  } catch (err) {
    toast(`Google Sheets nicht erreichbar, lokale Kopie wird genutzt: ${err.message}`, true);
  }
  zeichne();
}

start();
