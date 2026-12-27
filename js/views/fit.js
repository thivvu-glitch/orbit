// Gemeinsame Bausteine für Training, Übungen und Ernährung.
import * as store from '../store.js';
import { esc } from '../ui.js';
import { zahl } from '../logic.js';
import { proteinZiel as proteinZielBerechnet } from '../energie.js';

export const FARBE = '#A4C06D';

// Körpergewicht: letzter Eintrag im Gewichtsverlauf, sonst der Wert aus den Einstellungen
export function kg() {
  const letzter = [...store.alle('gewicht')]
    .filter((e) => Number(e.kg) > 0)
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)))[0];
  return letzter ? Number(letzter.kg) : Number(store.getEinstellungen().kg) || 83;
}

// Angaben für den Kalorienverbrauch (Mehr → Körper und Ziel)
export function profil() {
  const e = store.getEinstellungen();
  return {
    kg: kg(),
    cm: Number(e.cm) || 0,
    alter: Number(e.alter) || 0,
    geschlecht: e.geschlecht === 'w' ? 'w' : 'm',
    alltag: e.alltag || 'sitzend',
    eigenerBedarf: Number(e.eigenerBedarf) || 0,
  };
}
export const zielId = () => store.getEinstellungen().ziel || 'rekomp';
export const proteinZiel = () => proteinZielBerechnet(kg(), store.getEinstellungen().proteinZiel);
export const zahlDe = (n) => zahl(n, 2);

const PFADE = {
  hantel: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  raster: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  blatt: '<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
  zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  play: '<path d="M8 5l11 7-11 7V5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  links: '<path d="M15 6l-6 6 6 6"/>',
  rechts: '<path d="M9 6l6 6-6 6"/>',
  pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  hoch: '<path d="M6 15l6-6 6 6"/>',
  runter: '<path d="M6 9l6 6 6-6"/>',
  tonne: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  lupe: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  flamme: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2.5 2 3 4 1-2 0-5 0-7z"/>',
  kurve: '<path d="M4 18l5-6 4 3 7-9"/><path d="M15 6h5v5"/>',
  haus: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  waage: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 10a3.5 3.5 0 0 1 7 0"/><path d="M12 10l1.5-2"/>',
  kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  wuerfel: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/>',
  tauschen: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  pinsel: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M11 7l6 6"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9v6M11 9v6M14 9v6M17 9v6"/>',
};

export function icon(name, groesse = 20) {
  return `<svg class="ic" aria-hidden="true" width="${groesse}" height="${groesse}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PFADE[name] || ''}</svg>`;
}

// Kleines Bild einer Übung: die Endposition der Zeichnung, bei eigenen Übungen der Anfangsbuchstabe
export function daumen(u, gross = false) {
  const cls = gross ? 'thumb gross' : 'thumb';
  const bild = u && u.bilder && u.bilder.length ? u.bilder[u.bilder.length - 1] : '';
  if (bild) return `<span class="${cls}"><img src="${esc(bild)}" alt="" loading="lazy"></span>`;
  return `<span class="${cls} leer" aria-hidden="true">${esc((u && u.name ? u.name : '?')[0])}</span>`;
}

// Grosse Zeichnung mit Start- und Endposition
export function zeichnung(u) {
  const bilder = (u && u.bilder) || [];
  if (!bilder.length) return `<div class="zeichnung leer ecken"><span>${esc((u && u.name ? u.name : '?')[0])}</span><p class="hint">Eigene Übung, keine Zeichnung</p></div>`;
  return `<div class="zeichnung ecken">
    <div class="zeichnung-bilder">${bilder.map((b) => `<img src="${esc(b)}" alt="" loading="lazy">`).join('')}</div>
    <span class="zeichnung-tag links" aria-hidden="true">START</span>${bilder.length > 1 ? '<span class="zeichnung-tag rechts" aria-hidden="true">ENDE</span>' : ''}
  </div>`;
}

// Liniendiagramm als SVG. werte: Zahlen (älteste zuerst)
export function linie(werte, { breite = 320, hoehe = 140, achse = true, label = '' } = {}) {
  if (werte.length < 2) return '';
  const min = Math.min(...werte);
  const max = Math.max(...werte);
  const spanne = max - min || 1;
  const links = achse ? 30 : 4;
  const oben = 10;
  const unten = 10;
  const x = (i) => links + (i * (breite - links - 8)) / (werte.length - 1);
  const y = (v) => oben + ((max - v) / spanne) * (hoehe - oben - unten);
  const punkte = werte.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  let gitter = '';
  if (achse) {
    for (const v of [max, (max + min) / 2, min]) {
      gitter += `<line x1="${links}" y1="${y(v).toFixed(1)}" x2="${breite}" y2="${y(v).toFixed(1)}" class="gitter"/><text x="0" y="${(y(v) + 3).toFixed(1)}" class="achse">${esc(zahl(v, 1))}</text>`;
    }
  }
  const flaeche = `${x(0).toFixed(1)},${hoehe - unten} ${punkte} ${x(werte.length - 1).toFixed(1)},${hoehe - unten}`;
  const letzte = werte.length - 1;
  const punkteKreise = achse
    ? werte.map((v, i) => (i === letzte ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" class="punkt"/>`)).join('')
    : '';
  return `<svg class="linie" viewBox="0 0 ${breite} ${hoehe}" role="img" aria-label="${esc(label)}">
    ${gitter}<polygon points="${flaeche}" class="flaeche"/>
    <polyline points="${punkte}" class="glow"/><polyline points="${punkte}" class="strich"/>
    ${punkteKreise}<circle cx="${x(letzte).toFixed(1)}" cy="${y(werte[letzte]).toFixed(1)}" r="${achse ? 5 : 3}" class="letzter"/>
  </svg>`;
}
