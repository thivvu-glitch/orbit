// Übungsdatenbank: Free Exercise DB (gemeinfrei, rund 900 Übungen mit je zwei Fotos und Anleitung).
// Alle Übungen der App kommen von hier. Die Liste wird von GitHub geladen und im Browser
// zwischengespeichert, damit die App auch ohne Netz Plan und Übungen zeigen kann.
// Quelle: https://github.com/yuhonas/free-exercise-db

import { HAUPT } from './seed.js';

export const DB_BASIS = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/';
export const DB_QUELLE = 'https://github.com/yuhonas/free-exercise-db';

const SPEICHER_KEY = 'orbit.uebungsdb.v1';
// Kategorien, die im Pool und bei der Auswahl vorkommen (Dehnen und Plyometrie bleiben draussen)
const KRAFT_KATEGORIEN = ['strength', 'powerlifting', 'olympic weightlifting', 'strongman'];

export function bildUrl(dbId, nr = 0) {
  return dbId ? `${DB_BASIS}exercises/${dbId}/${nr}.jpg` : '';
}

const MUSKEL_DE = {
  quadriceps: 'Oberschenkel vorne', hamstrings: 'Beinbeuger', glutes: 'Gesäss', calves: 'Waden',
  adductors: 'Adduktoren', abductors: 'Abduktoren', lats: 'Latissimus', 'middle back': 'Mittlerer Rücken',
  'lower back': 'Unterer Rücken', traps: 'Trapez', chest: 'Brust', shoulders: 'Schultern', biceps: 'Bizeps',
  triceps: 'Trizeps', forearms: 'Unterarme', abdominals: 'Bauch', neck: 'Nacken',
};

const GRUPPE_VON_MUSKEL = {
  quadriceps: 'Beine', hamstrings: 'Beine', glutes: 'Beine', calves: 'Beine', adductors: 'Beine', abductors: 'Beine',
  lats: 'Rücken', 'middle back': 'Rücken', 'lower back': 'Rücken', traps: 'Rücken', neck: 'Rücken',
  chest: 'Brust', shoulders: 'Schulter', biceps: 'Arme', triceps: 'Arme', forearms: 'Arme', abdominals: 'Core',
};

const GERAET_DE = {
  barbell: 'Langhantel', dumbbell: 'Kurzhantel', cable: 'Kabelzug', machine: 'Maschine', 'body only': 'Körpergewicht',
  kettlebells: 'Kettlebell', bands: 'Band', 'e-z curl bar': 'SZ-Stange', 'medicine ball': 'Medizinball',
  'exercise ball': 'Gymnastikball', 'foam roll': 'Faszienrolle', other: 'Sonstiges',
};

const SCHRITT_VON_GERAET = { barbell: 2.5, 'e-z curl bar': 1.25, dumbbell: 1.25, cable: 2.5, machine: 5, kettlebells: 4 };

export function muskelnDe(liste) {
  return (liste || []).map((m) => MUSKEL_DE[m] || m).join(', ');
}

export function geraetDe(geraet) {
  return GERAET_DE[geraet] || (geraet ? String(geraet) : 'Sonstiges');
}

// Muskelgruppe der App (Beine, Rücken, …) aus dem ersten Hauptmuskel. Leer, wenn keine passt.
export function gruppeVon(e) {
  if (e.category === 'cardio') return 'Ausdauer';
  const m = (e.primaryMuscles || [])[0];
  return GRUPPE_VON_MUSKEL[m] || '';
}

function slugId(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Die Id, unter der eine Datenbank-Übung in der App geführt wird (Plan, Training, Einheiten).
export function dbId2Id(dbId) {
  return `db-${slugId(dbId)}`;
}

// Eine Datenbank-Übung als Eintrag für die App. Alles kommt aus der Datenbank.
export function ausDatenbank(e) {
  const cardio = e.category === 'cardio';
  const isolation = e.mechanic === 'isolation';
  const haupt = HAUPT.some((h) => h.dbId === e.id);
  return {
    id: dbId2Id(e.id),
    name: e.name,
    gruppe: gruppeVon(e),
    typ: cardio ? 'Ausdauer' : haupt ? 'Haupt' : 'Zusatz',
    geraet: geraetDe(e.equipment),
    met: cardio ? 7 : isolation ? 3.5 : 5,
    schritt: cardio ? 0 : SCHRITT_VON_GERAET[e.equipment] ?? 0,
    bild: bildUrl(e.id, 0),
    bild2: (e.images || []).length > 1 ? bildUrl(e.id, 1) : '',
    muskeln: muskelnDe(e.primaryMuscles),
    muskeln2: muskelnDe(e.secondaryMuscles),
    anleitung: (e.instructions || []).join('\n'),
    sprache: 'en',
    level: e.level || '',
    dbId: e.id,
  };
}

// Suche: jedes Suchwort muss am Anfang eines Wortes im Namen stehen ("row" findet "Barbell Row", nicht "Throw")
export function suche(liste, text, gruppe = '', max = 20) {
  const woerter = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
  return liste
    .filter((e) => !gruppe || e.gruppe === gruppe)
    .filter((e) => {
      const teile = e.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      return woerter.every((w) => teile.some((t) => t.startsWith(w)));
    })
    .slice(0, max);
}

// ---------- Laden und Zwischenspeicher ----------

let roh = null; // rohe Einträge der Datenbank, so wie GitHub sie liefert
let aufbereitet = null; // { pool, nachId }

function lesenZwischenspeicher() {
  try {
    const text = localStorage.getItem(SPEICHER_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function schreibenZwischenspeicher(daten) {
  try {
    localStorage.setItem(SPEICHER_KEY, JSON.stringify(daten));
  } catch {
    // voll oder gesperrt: dann eben ohne Zwischenspeicher
  }
}

roh = lesenZwischenspeicher();

// Holt die Datenbank von GitHub. Ohne Netz gilt der Stand vom letzten Start.
export async function ladeDatenbank() {
  let antwort = null;
  try {
    antwort = await fetch(`${DB_BASIS}dist/exercises.json`);
  } catch {
    antwort = null;
  }
  if (!antwort || !antwort.ok) {
    if (roh) return roh;
    throw new Error('Übungsdatenbank nicht erreichbar. Bitte einmal mit Netz öffnen.');
  }
  roh = await antwort.json();
  aufbereitet = null;
  schreibenZwischenspeicher(roh);
  return roh;
}

// Nur für Tests: eine kleine Datenbank statt der echten setzen.
export function datenbankSetzen(eintraege) {
  roh = eintraege;
  aufbereitet = null;
}

function bereit() {
  if (!aufbereitet) {
    const alle = (roh || []).map((e) => ({ e, u: ausDatenbank(e) }));
    aufbereitet = {
      // Was im Pool steht und ausgewählt werden kann: Kraft und Ausdauer mit Foto
      pool: alle
        .filter(({ e, u }) => (KRAFT_KATEGORIEN.includes(e.category) || e.category === 'cardio') && u.gruppe && (e.images || []).length > 0)
        .map(({ u }) => u),
      // Alle Einträge, auch die, die nicht im Pool stehen (für Übungen im Plan)
      nachId: new Map(alle.map(({ u }) => [u.id, u])),
    };
  }
  return aufbereitet;
}

export function datenbankPool() {
  return bereit().pool;
}

export function datenbankUebung(id) {
  return bereit().nachId.get(id) || null;
}
