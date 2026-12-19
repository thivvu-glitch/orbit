// Smoke-Test: jede Ansicht rendert mit Startdaten ohne Laufzeitfehler und ohne "undefined"/"NaN" im HTML.
// Läuft ohne Browser, weil die Views nur HTML-Text zurückgeben.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k),
};

const store = await import('../js/store.js');
const heute = await import('../js/views/heute.js');
const fitness = await import('../js/views/fitness.js');
const haushalt = await import('../js/views/haushalt.js');
const einkauf = await import('../js/views/einkauf.js');
const orga = await import('../js/views/orga.js');
const einstellungen = await import('../js/views/einstellungen.js');

await store.init();

const ansichten = {
  viewHeute: heute.viewHeute,
  viewFitness: fitness.viewFitness,
  viewUebungen: fitness.viewUebungen,
  viewUebung: () => fitness.viewUebung('kniebeuge'),
  viewUebungFehlt: () => fitness.viewUebung('gibt-es-nicht'),
  viewHaushalt: haushalt.viewHaushalt,
  viewEinkauf: einkauf.viewEinkauf,
  viewOrga: orga.viewOrga,
  viewEinstellungen: einstellungen.viewEinstellungen,
};

for (const [name, fn] of Object.entries(ansichten)) {
  test(`${name} rendert mit Startdaten`, () => {
    const html = fn();
    assert.equal(typeof html, 'string');
    assert.ok(html.length > 100, 'nicht leer');
    assert.doesNotMatch(html, /undefined|NaN/, 'keine kaputten Werte im HTML');
  });
}

test('Aktionen und Formulare sind pro Modul exportiert', () => {
  for (const mod of [fitness, haushalt, einkauf, orga, einstellungen]) {
    assert.equal(typeof mod.aktionen, 'object');
    assert.equal(typeof mod.formulare, 'object');
  }
});

test('Aktionsnamen im HTML haben einen Handler (Event-Delegation)', () => {
  const aktionen = {
    ...fitness.aktionen, ...haushalt.aktionen, ...einkauf.aktionen,
    ...orga.aktionen, ...einstellungen.aktionen,
  };
  const formulare = {
    ...fitness.formulare, ...haushalt.formulare, ...einkauf.formulare,
    ...orga.formulare, ...einstellungen.formulare,
  };
  const alleHtml = Object.values(ansichten).map((fn) => fn()).join('\n');
  const genutzt = [...alleHtml.matchAll(/data-(?:action|change)="([^"]+)"/g)].map((m) => m[1]);
  const formGenutzt = [...alleHtml.matchAll(/data-form="([^"]+)"/g)].map((m) => m[1]);
  const fehlend = [...new Set(genutzt)].filter((a) => !aktionen[a]);
  const fehlendeFormulare = [...new Set(formGenutzt)].filter((f) => !formulare[f]);
  assert.deepEqual(fehlend, [], 'fehlende Aktionen');
  assert.deepEqual(fehlendeFormulare, [], 'fehlende Formulare');
});
