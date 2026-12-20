// Gemeinsame Bausteine für alle Fitness-Screens: Farbe, Unternavigation, Block, Gym, Übungen.
import * as store from '../store.js';
import { esc } from '../ui.js';
import { blockWoche, phaseVon, laufenderBlock, BLOCK_WOCHEN } from '../logic.js';
import { STANDARD_GYM, HAUPT } from '../seed.js';
import { datenbankPool, datenbankUebung, dbId2Id } from '../uebungsdb.js';

export const FARBE = '#FF7A3D';

// Alle Übungen, die man auswählen kann: die Datenbank plus eigene Übungen.
// Gespeichert wird nur, was man selbst geändert hat (eigenes Foto) oder selbst erfasst.
export function pool() {
  const aenderungen = new Map(store.alle('uebungen').filter((u) => u.dbId).map((u) => [u.id, u]));
  const db = datenbankPool().map((u) => (aenderungen.has(u.id) ? { ...u, ...aenderungen.get(u.id) } : u));
  return [...db, ...store.alle('uebungen').filter((u) => !u.dbId)];
}

// Eine Übung anhand ihrer Id. Datenbank-Übungen kommen aus der Datenbank, eigene aus dem Speicher.
export function uebungNachId(id) {
  const eigene = store.alle('uebungen').find((u) => u.id === id);
  if (eigene && !eigene.dbId) return eigene;
  const aus = datenbankUebung(id);
  if (aus) {
    const aenderung = Object.fromEntries(Object.entries(eigene || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return { ...aus, ...aenderung };
  }
  return null;
}

export function uebungVon(id) {
  return (
    uebungNachId(id) || {
      id, name: 'Übung nicht in der Datenbank', gruppe: '', typ: 'Zusatz', geraet: '', met: 5, schritt: 0,
      bild: '', bild2: '', muskeln: '', muskeln2: '', anleitung: '',
    }
  );
}

// Die drei Hauptübungen für den Fortschritt, mit kurzen Namen für die Kacheln
export function hauptUebungen() {
  return HAUPT.map((h) => ({ ...uebungVon(dbId2Id(h.dbId)), name: h.kurz }));
}

const einst = () => store.getEinstellungen();
export const kg = () => Number(einst().kg) || 83;
export const kcalZiel = () => Number(einst().kcalZiel) || 2600;
export const proteinZiel = () => Number(einst().proteinZiel) || 0;

export function blockInfo(jetzt = new Date()) {
  const plan = store.alle('plan');
  const block = laufenderBlock(plan, jetzt);
  const blockPlan = plan.filter((p) => Number(p.block) === block);
  const start = blockPlan[0] ? blockPlan[0].start : '';
  const woche = blockWoche(start, jetzt);
  return { plan, block, blockPlan, start, woche, wocheAnzeige: Math.min(woche, BLOCK_WOCHEN), phase: phaseVon(woche) };
}

export function gyms() {
  const liste = store.alle('gyms');
  return liste.length ? liste : [STANDARD_GYM];
}

export function aktiverGym() {
  const id = einst().gymId;
  const liste = gyms();
  return liste.find((g) => g.id === id) || liste[0];
}

export function gymGeraete(gym) {
  return String((gym && gym.geraete) || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

export function hatGeraet(uebung, gym = aktiverGym()) {
  const geraete = gymGeraete(gym);
  return !geraete.length || !uebung.geraet || geraete.includes(uebung.geraet);
}

const TABS = [
  ['fitness', 'Heute'],
  ['training', 'Training'],
  ['uebungen', 'Pool'],
  ['fortschritt', 'Fortschritt'],
  ['essen', 'Essen'],
];

// Unternavigation wie im Prototyp
export function fitnessNav(aktiv) {
  return `<nav class="subnav" aria-label="Fitness-Bereiche" style="--c:${FARBE}">${TABS.map(
    ([r, label]) => `<a href="#/${r}" class="${r === aktiv ? 'on' : ''}" ${r === aktiv ? 'aria-current="page"' : ''}>${esc(label)}</a>`
  ).join('')}</nav>`;
}

// Bild einer Übung als kleines Vorschaubild (oder Platzhalter mit Anfangsbuchstaben)
export function vorschau(uebung, gross = false) {
  const cls = gross ? 'thumb thumb-l' : 'thumb';
  if (uebung.bild) return `<span class="${cls}"><img src="${esc(uebung.bild)}" alt="" loading="lazy"></span>`;
  return `<span class="${cls} leer" aria-hidden="true">${esc((uebung.name || '?')[0])}</span>`;
}

export const zahlDe = (n) => String(n).replace('.', ',');
