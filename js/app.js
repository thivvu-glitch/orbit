// Einstieg: Routing, Navigation, Design, Ereignisse (Event-Delegation).
// Bereiche: Home, Training, Ernährung, Mehr (dort auch der Übungspool und der Verlauf).
import * as store from './store.js';
import { toast } from './ui.js';
import { ladeUebungen } from './uebungsdb.js';
import { aufraeumen } from './plan.js';
import * as fitness from './views/fitness.js';
import * as planView from './views/plan.js';
import * as training from './views/training.js';
import * as pool from './views/pool.js';
import * as fortschritt from './views/fortschritt.js';
import * as essen from './views/essen.js';
import * as einstellungen from './views/einstellungen.js';
import * as home from './views/home.js';
import * as coach from './views/coach.js';
import { icon } from './views/fit.js';
import { designVon, variablen, cssText, schriftUrl } from './farbe.js';

const ROUTEN = {
  home: home.viewHome,
  coach: coach.viewCoach,
  training: fitness.viewTraining,
  plan: planView.viewPlan,
  einheit: training.viewEinheit,
  verlauf: fortschritt.viewVerlauf,
  uebungen: pool.viewUebungen,
  uebung: pool.viewUebung,
  essen: essen.viewEssen,
  einstellungen: einstellungen.viewEinstellungen,
};

// Navigation unten: Route, Beschriftung, Symbol und die Routen, bei denen der Tab leuchtet
const NAV = [
  { id: 'home', label: 'HOME', icon: 'haus', routen: ['home'] },
  { id: 'training', label: 'TRAINING', icon: 'hantel', routen: ['training', 'plan', 'einheit', 'coach'] },
  { id: 'essen', label: 'ERNÄHRUNG', icon: 'blatt', routen: ['essen'] },
  { id: 'einstellungen', label: 'MEHR', icon: 'zahnrad', routen: ['einstellungen', 'uebungen', 'uebung', 'verlauf'] },
];

export const MODULE = [home, coach, fitness, planView, training, pool, fortschritt, essen, einstellungen];
const AKTIONEN = Object.assign({}, ...MODULE.map((m) => m.aktionen));
const FORMULARE = Object.assign({}, ...MODULE.map((m) => m.formulare));

const view = document.getElementById('view');
const nav = document.getElementById('nav');

// Route aus der Adresse, z. B. #/uebung/ek0042 → { r: 'uebung', param: 'ek0042' }
function aktuelleRoute() {
  const [r, ...rest] = (location.hash.replace(/^#\//, '') || 'home').split('/');
  const param = decodeURIComponent(rest.join('/'));
  return ROUTEN[r] ? { r, param } : { r: 'home', param: '' };
}

function zeichneNav(r, param) {
  // Übungen für einen Plan aussuchen gehört zum Training
  const tab = r === 'uebungen' && param ? 'training' : (NAV.find((n) => n.routen.includes(r)) || NAV[0]).id;
  nav.innerHTML = NAV.map((n) => {
    const an = n.id === tab;
    return `<a href="#/${n.id}" class="${an ? 'an' : ''}" ${an ? 'aria-current="page"' : ''}>${icon(n.icon, 22)}<span>${n.label}</span></a>`;
  }).join('');
}

// Design aus den Einstellungen: Farben, Schrift. Die fertigen Werte merkt sich die App auch für den
// nächsten Start (index.html setzt sie vor dem ersten Zeichnen, damit nichts aufblitzt).
let letztesDesign = '';
function designAnwenden() {
  const d = designVon(store.getEinstellungen());
  const schluessel = JSON.stringify(d);
  if (schluessel === letztesDesign) return;
  letztesDesign = schluessel;
  const vars = variablen(d);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  delete root.dataset.stil;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', vars['--grund']);
  const url = schriftUrl(d.schrift);
  let link = document.getElementById('schriften');
  if (!link) {
    link = document.createElement('link');
    link.id = 'schriften';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (url && link.getAttribute('href') !== url) link.setAttribute('href', url);
  if (!url) link.removeAttribute('href');
  try {
    localStorage.setItem('orbit.design', JSON.stringify({ css: cssText(vars), schrift: url, grund: vars['--grund'] }));
  } catch {
    /* Speicher gesperrt */
  }
}

function zeichne() {
  designAnwenden();
  const { r, param } = aktuelleRoute();
  const schluessel = param ? `${r}/${param}` : r;
  // Fokus und Cursor merken, damit z. B. die Suche beim Tippen nicht den Fokus verliert
  const aktiv = document.activeElement;
  const fokusId = aktiv && aktiv.id && view.contains(aktiv) ? aktiv.id : '';
  let auswahl = null;
  try {
    auswahl = fokusId && typeof aktiv.selectionStart === 'number' ? [aktiv.selectionStart, aktiv.selectionEnd] : null;
  } catch {
    auswahl = null;
  }
  const merke = view.scrollTop;
  const gleicheRoute = view.dataset.route === schluessel;
  view.innerHTML = ROUTEN[r](param);
  view.dataset.route = schluessel;
  view.scrollTop = gleicheRoute ? merke : 0;
  zeichneNav(r, param);
  uhrenStellen();
  // Sprungziel, z. B. #/einstellungen/koerper
  const sprung = !gleicheRoute && view.querySelector('[data-ziel]');
  if (sprung) sprung.scrollIntoView({ block: 'start' });
  if (fokusId && gleicheRoute) {
    const el = document.getElementById(fokusId);
    if (el) {
      el.focus({ preventScroll: true });
      if (auswahl && el.setSelectionRange) {
        try {
          el.setSelectionRange(auswahl[0], auswahl[1]);
        } catch {
          /* Feldtyp ohne Cursor */
        }
      }
    }
  }
}

async function ausfuehren(fn, el, e, fehlerText) {
  try {
    await fn(el, e);
  } catch (err) {
    toast(err.message || fehlerText, true);
  }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = AKTIONEN[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  ausfuehren(fn, el, e, 'Da ist etwas schiefgelaufen');
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = AKTIONEN[el.dataset.change];
  if (fn) ausfuehren(fn, el, e, 'Fehler beim Speichern');
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  if (!el) return;
  const fn = AKTIONEN[el.dataset.input];
  if (fn) ausfuehren(fn, el, e, 'Fehler');
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const fn = FORMULARE[form.dataset.form];
  if (fn) ausfuehren(fn, form, e, 'Fehler beim Speichern');
});

window.addEventListener('hashchange', zeichne);

// Produktbild lädt nicht (z. B. ohne Netz): stattdessen das Symbol zeigen
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    const rahmen = img && img.tagName === 'IMG' ? img.closest('.ess-bild') : null;
    if (!rahmen || !rahmen.dataset.symbol) return;
    rahmen.classList.add('symbol');
    rahmen.textContent = rahmen.dataset.symbol;
  },
  true
);

// Uhr im Training läuft, ohne die Seite neu zu zeichnen
function zeit(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
}
function uhrenStellen() {
  const jetzt = Date.now();
  document.querySelectorAll('[data-uhr="seit"]').forEach((el) => {
    el.textContent = zeit(jetzt - Number(el.dataset.start));
  });
  document.querySelectorAll('[data-uhr="pause"]').forEach((el) => {
    const rest = Number(el.dataset.bis) - jetzt;
    el.textContent = rest > 0 ? zeit(rest) : 'LOS!';
    el.closest('.pause')?.classList.toggle('vorbei', rest <= 0);
  });
}
setInterval(uhrenStellen, 1000);

store.beobachten(zeichne);

async function start() {
  try {
    if ((await store.init()) === 'offline') toast('Kein Netz: Orbit nutzt die Kopie auf deinem Handy und sendet später.');
  } catch (err) {
    toast(`Google Sheets nicht erreichbar, lokale Kopie wird genutzt: ${err.message}`, true);
  }
  try {
    await ladeUebungen();
  } catch (err) {
    toast(`Übungen konnten nicht geladen werden: ${err.message}`, true);
  }
  try {
    await aufraeumen();
  } catch (err) {
    toast(`Alte Daten konnten nicht umgestellt werden: ${err.message}`, true);
  }
  zeichne();
}

// Offline-Start: Service Worker nur über https (GitHub Pages) oder localhost; in einer Vorschau ohne Erlaubnis still weglassen
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch {
    /* nicht erlaubt */
  }
}

start();
