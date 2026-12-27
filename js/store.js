// Datenschicht: lokal (localStorage) oder Google Sheets über das Apps-Script-Backend.
import { seedState } from './seed.js';

// Sammlungen, die die App lädt. Haushalt, Einkauf und Orga sind zurzeit ausgeblendet und werden nicht geladen;
// ihre Daten bleiben im Sheet. plaene = deine Trainingspläne, plan = die Übungen in den Plänen.
export const COLLECTIONS = ['uebungen', 'plaene', 'plan', 'training', 'einheiten', 'essen', 'gewicht', 'vorlagen', 'aktivitaet'];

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

// ---------- Warteschlange für Änderungen ohne Netz ----------
// Klappt das Senden ans Sheet nicht, weil kein Netz da ist, bleibt die Änderung hier und geht später raus,
// in der richtigen Reihenfolge. Fehler vom Sheet selbst (z. B. falsches Token) werden weiter gemeldet.
const WARTE_KEY = 'alltag.warteschlange';
let warteschlange = lade(WARTE_KEY, []);
let sendetGerade = null;

class NetzFehler extends Error {}

export function wartend() {
  return warteschlange.length;
}

async function senden(op) {
  try {
    return await anfrage(op.action, op.daten);
  } catch (err) {
    // fetch wirft TypeError, wenn das Netz fehlt; eine Antwort ohne JSON zählt auch als Netzproblem
    if (err instanceof TypeError || err instanceof SyntaxError || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      throw new NetzFehler(err.message);
    }
    throw err;
  }
}

// Wartende Änderungen senden. Gibt true zurück, wenn danach nichts mehr wartet.
export async function nachsenden() {
  if (!istRemote()) return true;
  if (sendetGerade) return sendetGerade;
  const lauf = (async () => {
    try {
      while (warteschlange.length) {
        await senden(warteschlange[0]);
        warteschlange.shift();
        speichere(WARTE_KEY, warteschlange);
      }
      return true;
    } catch (err) {
      if (err instanceof NetzFehler) return false;
      throw err;
    }
  })();
  sendetGerade = lauf;
  try {
    return await lauf;
  } finally {
    // erst hier zurücksetzen: ein Lauf ohne Wartendes endet sofort und dürfte sonst hängen bleiben
    if (sendetGerade === lauf) sendetGerade = null;
    aktualisieren();
  }
}

// Eine Änderung ans Sheet: zuerst Wartendes, dann diese. Ohne Netz kommt sie in die Warteschlange.
async function ansSheet(action, daten) {
  if (!istRemote()) return;
  const op = { action, daten };
  if (warteschlange.length && !(await nachsenden())) {
    warteschlange.push(op);
    speichere(WARTE_KEY, warteschlange);
    aktualisieren();
    return;
  }
  try {
    await senden(op);
  } catch (err) {
    if (!(err instanceof NetzFehler)) throw err;
    warteschlange.push(op);
    speichere(WARTE_KEY, warteschlange);
    aktualisieren();
  }
}

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', () => nachsenden().catch(() => {}));
  setInterval(() => {
    if (warteschlange.length) nachsenden().catch(() => {});
  }, 60000);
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
    // Zuerst wartende Änderungen senden. Klappt das nicht (kein Netz), bleibt die lokale Kopie.
    if (!(await nachsenden())) {
      aktualisieren();
      return 'offline';
    }
    const ergebnisse = await Promise.all(COLLECTIONS.map((c) => anfrage('list', { collection: c })));
    state = Object.fromEntries(COLLECTIONS.map((c, i) => [c, ergebnisse[i].rows]));
    lokalSpeichern();
    aktualisieren();
  } catch (err) {
    aktualisieren();
    // Kein Netz: mit der Kopie auf dem Gerät weiterarbeiten
    if (err instanceof TypeError || err instanceof SyntaxError) return 'offline';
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
  await ansSheet('upsert', { collection: coll, items: [zeile] });
  return zeile;
}

export async function speichernViele(coll, items) {
  const jetzt = new Date().toISOString();
  const zeilen = items.map((i) => ({ ...i, id: i.id || neueId(), aktualisiert: jetzt }));
  const ids = new Set(zeilen.map((z) => z.id));
  state[coll] = [...alle(coll).filter((x) => !ids.has(x.id)), ...zeilen];
  lokalSpeichern();
  aktualisieren();
  if (zeilen.length) await ansSheet('upsert', { collection: coll, items: zeilen });
  return zeilen;
}

export async function entfernen(coll, id) {
  state[coll] = alle(coll).filter((x) => x.id !== id);
  lokalSpeichern();
  aktualisieren();
  await ansSheet('delete', { collection: coll, id });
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
  for (const x of weg) await ansSheet('delete', { collection: coll, id: x.id });
  return speichernViele(coll, items);
}
