// Übungen: 269 gezeichnete Übungen aus data/uebungen.json (Everkinetic, CC BY-SA 4.0, deutsch ergänzt)
// plus deine eigenen Übungen aus der Sammlung "uebungen".
import * as store from './store.js';

export const QUELLE = 'Zeichnungen und Anleitungen: Everkinetic (everkinetic.com), CC BY-SA 4.0, eingefärbt und mit deutschen Namen';

// Die drei Hauptübungen für die Statistik auf der Trainingsseite
export const BIG3 = [
  { id: 'ek0042', kurz: 'Bankdrücken' },
  { id: 'ek0122', kurz: 'Kniebeuge' },
  { id: 'ek0099', kurz: 'Kreuzheben' },
];

// Ids aus früheren Versionen der App, die auf die neuen Übungen zeigen
export const ALTE_IDS = {
  kniebeuge: 'ek0122',
  bankdruecken: 'ek0042',
  kreuzheben: 'ek0099',
  'db-barbell-squat': 'ek0122',
  'db-barbell-bench-press-medium-grip': 'ek0042',
  'db-barbell-deadlift': 'ek0099',
  'db-romanian-deadlift': 'ek0118',
  'db-leg-press': 'ek0127',
  'db-pullups': 'ek0087',
};

// Häufige Übungen stehen im Pool zuerst, danach alle anderen alphabetisch
export const BELIEBT = [
  'ek0042', 'ek0122', 'ek0099', 'ek0118', 'ek0127', 'ek0087', 'ek0025', 'ek0093', 'ek0029', 'ek0004',
  'ek0018', 'ek0055', 'ek0061', 'ek0056', 'ek0048', 'ek0054', 'ek0115', 'ek0142', 'ek0117', 'ek0138',
  'ek0211', 'ek0227', 'ek0224', 'ek0205', 'ek0206', 'ek0183', 'ek0281', 'ek0279', 'ek0109', 'ek0103',
  'ek0291', 'ek0113', 'ek0285', 'ek0077', 'ek0172',
];
const rang = new Map(BELIEBT.map((id, i) => [id, i]));

let liste = [];
let nachId = new Map();

export function uebungenSetzen(eintraege) {
  liste = [...(eintraege || [])].sort((a, b) => (rang.get(a.id) ?? 999) - (rang.get(b.id) ?? 999) || a.name.localeCompare(b.name, 'de'));
  nachId = new Map(liste.map((u) => [u.id, u]));
}

export async function ladeUebungen() {
  if (liste.length) return liste;
  const antwort = await fetch('data/uebungen.json');
  if (!antwort.ok) throw new Error('Übungsliste nicht gefunden');
  uebungenSetzen(await antwort.json());
  return liste;
}

// Eigene Übungen: { id, name, gruppe, geraet, art, met, schritt, eigen: true }
export function eigeneUebungen() {
  return store
    .alle('uebungen')
    .filter((u) => u.eigen === true || u.eigen === 'true' || String(u.id).startsWith('eigen-'))
    .map((u) => ({
      ...u,
      eigen: true,
      met: Number(u.met) || 4,
      schritt: Number(u.schritt) || 0,
      bilder: [],
      muskeln: [],
      muskeln2: [],
      anleitung: [],
    }));
}

export function alleUebungen() {
  return [...eigeneUebungen(), ...liste];
}

export function uebungNachId(id) {
  return nachId.get(id) || eigeneUebungen().find((u) => u.id === id) || null;
}

// Nie undefined: für Sätze aus alten Versionen ohne passende Übung
export function uebungVon(id) {
  return uebungNachId(id) || { id, name: 'Unbekannte Übung', gruppe: '', geraet: '', art: 'Isolation', met: 4, schritt: 2.5, bilder: [], muskeln: [], muskeln2: [], anleitung: [] };
}

// Suche: jedes Wort muss im deutschen oder englischen Namen, in der Gruppe, im Gerät oder bei den Muskeln vorkommen
export function suche(eintraege, text = '', gruppe = '') {
  const woerter = String(text).toLowerCase().split(/\s+/).filter(Boolean);
  return eintraege.filter((u) => {
    if (gruppe === 'Eigene' && !u.eigen) return false;
    if (gruppe && gruppe !== 'Eigene' && u.gruppe !== gruppe) return false;
    if (!woerter.length) return true;
    const heu = [u.name, u.en, u.gruppe, u.geraet, ...(u.muskeln || []), ...(u.muskeln2 || [])].join(' ').toLowerCase();
    return woerter.every((w) => heu.includes(w));
  });
}
