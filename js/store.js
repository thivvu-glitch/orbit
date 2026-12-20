// Datenschicht: lokal (localStorage) oder Google Sheets über das Apps-Script-Backend.
import { seedState } from './seed.js';

export const COLLECTIONS = [
  'uebungen', 'plan', 'training', 'einheiten', 'essen',
  'haushalt', 'ausmisten', 'einkauf', 'termine', 'aufgaben', 'gyms', 'koerper',
];

const EINSTELLUNGEN_KEY = 'alltag.einstellungen';
const CACHE_KEY = 'alltag.daten';

let einstellungen = lade(EINSTELLUNGEN_KEY, {});
let state = {};
const hoerer = new Set();

function lade(key, fallback) {
  try {
    const wert = JSON.parse(localStorage.getItem(key));
    return wert ?? fallback;
  } catch {
    return fallback;
  }
}

function speichere(key, wert) {
  localStorage.setItem(key, JSON.stringify(wert));
}

function lokalSpeichern() {
  speichere(CACHE_KEY, state);
}

export function aktualisieren() {
  hoerer.forEach((fn) => fn());
}

export function beobachten(fn) {
  hoerer.add(fn);
  return () => hoerer.delete(fn);
}

export function getEinstellungen() {
  return { ...einstellungen };
}

export function setEinstellungen(patch) {
  einstellungen = { ...einstellungen, ...patch };
  speichere(EINSTELLUNGEN_KEY, einstellungen);
  aktualisieren();
}

export function istRemote() {
  return Boolean(einstellungen.url && einstellungen.token);
}

export function alle(coll) {
  return state[coll] || [];
}

export function neueId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

async function anfrage(action, payload = {}) {
  const antwort = await fetch(einstellungen.url, {
    method: 'POST',
    // text/plain vermeidet den CORS-Preflight, den Apps Script nicht beantwortet
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token: einstellungen.token, ...payload }),
  });
  const daten = await antwort.json();
  if (!daten.ok) throw new Error(daten.error || 'Unbekannter Fehler');
  return daten;
}

// Beim Start: Cache laden, dann (falls eingerichtet) die Sheets-Daten holen.
export async function init() {
  const cache = lade(CACHE_KEY, null);
  state = cache || seedState();
  if (!cache) lokalSpeichern();
  if (!istRemote()) {
    aktualisieren();
    return;
  }
  try {
    const ergebnisse = await Promise.all(COLLECTIONS.map((c) => anfrage('list', { collection: c })));
    state = Object.fromEntries(COLLECTIONS.map((c, i) => [c, ergebnisse[i].rows]));
    if (!state.uebungen.length && !state.plan.length) {
      // Erster Start mit Sheet: Startdaten hineinschreiben
      const seed = seedState();
      for (const c of COLLECTIONS) {
        if (seed[c] && seed[c].length) await anfrage('upsert', { collection: c, items: seed[c] });
      }
      state = seed;
    }
    lokalSpeichern();
    aktualisieren();
  } catch (err) {
    aktualisieren();
    throw err;
  }
}

export async function speichern(coll, item) {
  const zeile = { ...item, id: item.id || neueId(), aktualisiert: new Date().toISOString() };
  const liste = alle(coll);
  const pos = liste.findIndex((x) => x.id === zeile.id);
  state[coll] = pos >= 0 ? liste.map((x, i) => (i === pos ? zeile : x)) : [...liste, zeile];
  lokalSpeichern();
  aktualisieren();
  if (istRemote()) await anfrage('upsert', { collection: coll, items: [zeile] });
  return zeile;
}

export async function speichernViele(coll, items) {
  const jetzt = new Date().toISOString();
  const zeilen = items.map((i) => ({ ...i, id: i.id || neueId(), aktualisiert: jetzt }));
  const ids = new Set(zeilen.map((z) => z.id));
  state[coll] = [...alle(coll).filter((x) => !ids.has(x.id)), ...zeilen];
  lokalSpeichern();
  aktualisieren();
  if (istRemote() && zeilen.length) await anfrage('upsert', { collection: coll, items: zeilen });
  return zeilen;
}

export async function entfernen(coll, id) {
  state[coll] = alle(coll).filter((x) => x.id !== id);
  lokalSpeichern();
  aktualisieren();
  if (istRemote()) await anfrage('delete', { collection: coll, id });
}

export async function testen() {
  return anfrage('ping');
}

export function zuruecksetzen() {
  state = seedState();
  lokalSpeichern();
  aktualisieren();
}

// Entfernt alle Zeilen, auf die passt() zutrifft, und speichert items an ihrer Stelle.
export async function ersetzeViele(coll, passt, items) {
  const weg = alle(coll).filter(passt);
  const ids = new Set(weg.map((x) => x.id));
  state[coll] = alle(coll).filter((x) => !ids.has(x.id));
  lokalSpeichern();
  if (istRemote() && weg.length) await Promise.all(weg.map((x) => anfrage('delete', { collection: coll, id: x.id })));
  return speichernViele(coll, items);
}
