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

const { datenbankSetzen, dbId2Id } = await import('../js/uebungsdb.js');
const { FIXTURE } = await import('./datenbank-fixture.mjs');
datenbankSetzen(FIXTURE);

const store = await import('../js/store.js');
const heute = await import('../js/views/heute.js');
const fitness = await import('../js/views/fitness.js');
const training = await import('../js/views/training.js');
const pool = await import('../js/views/pool.js');
const fortschritt = await import('../js/views/fortschritt.js');
const essen = await import('../js/views/essen.js');
const haushalt = await import('../js/views/haushalt.js');
const einkauf = await import('../js/views/einkauf.js');
const orga = await import('../js/views/orga.js');
const einstellungen = await import('../js/views/einstellungen.js');

await store.init();
await (await import('../js/views/pool.js')).aufbereiten();

const ansichten = {
  viewHeute: heute.viewHeute,
  viewFitness: fitness.viewFitness,
  viewTrainingLeer: training.viewTraining,
  viewTrainingLaeuft: () => {
    localStorage.setItem('orbit.sitzung', JSON.stringify(training.neueSitzung('A')));
    const html = training.viewTraining();
    localStorage.removeItem('orbit.sitzung');
    return html;
  },
  viewUebungen: pool.viewUebungen,
  viewUebung: () => pool.viewUebung(dbId2Id('Barbell_Squat')),
  viewUebungFehlt: () => pool.viewUebung('gibt-es-nicht'),
  viewFortschritt: fortschritt.viewFortschritt,
  viewEssen: essen.viewEssen,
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
  for (const mod of [fitness, training, pool, fortschritt, essen, haushalt, einkauf, orga, einstellungen]) {
    assert.equal(typeof mod.aktionen, 'object');
    assert.equal(typeof mod.formulare, 'object');
  }
});

test('Aktionsnamen im HTML haben einen Handler (Event-Delegation)', () => {
  const aktionen = {
    ...fitness.aktionen, ...training.aktionen, ...pool.aktionen, ...fortschritt.aktionen, ...essen.aktionen,
    ...haushalt.aktionen, ...einkauf.aktionen,
    ...orga.aktionen, ...einstellungen.aktionen,
  };
  const formulare = {
    ...fitness.formulare, ...training.formulare, ...pool.formulare, ...fortschritt.formulare, ...essen.formulare,
    ...haushalt.formulare, ...einkauf.formulare,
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


test('Training: neue Einheit hat Ziele der Phase und vorgeschlagene Gewichte', () => {
  const s = training.neueSitzung('A');
  assert.equal(s.tag, 'A');
  const kb = s.zeilen.find((z) => z.uebungId === dbId2Id('Barbell_Squat'));
  assert.ok(kb, 'Kniebeuge ist in Tag A');
  assert.equal(kb.saetze.length, kb.ziel.saetze);
  assert.ok(Number(kb.saetze[0].kg) > 0, 'Startgewicht vorgeschlagen');
  assert.ok(kb.text.length > 10);
});

test('Keine doppelten Aktionsnamen zwischen den Modulen', () => {
  const module = [fitness, training, pool, fortschritt, essen, haushalt, einkauf, orga, einstellungen];
  const namen = module.flatMap((m) => Object.keys(m.aktionen));
  const doppelt = namen.filter((n, i) => namen.indexOf(n) !== i);
  assert.deepEqual(doppelt, []);
});

// Körper und Coach: die echten Formular-Handler mit gespeicherten Werten
const L = await import('../js/logic.js');
const plan = await import('../js/plan.js');
class FakeFormData {
  constructor(form) { this.werte = form.werte; }
  get(k) { const v = this.werte[k]; return v === undefined ? null : Array.isArray(v) ? v[0] : v; }
  getAll(k) { const v = this.werte[k]; return v === undefined ? [] : Array.isArray(v) ? v : [v]; }
}
const vor = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return L.iso(d); };

test('Körper: stehendes Gewicht senkt das Kalorienziel, Automatik aus lässt es', async () => {
  globalThis.FormData = FakeFormData;
  globalThis.document = { getElementById: () => ({ classList: { add() {}, remove() {} }, dataset: {}, textContent: '' }) };
  store.setEinstellungen({ zielGewicht: 80, kcalZiel: 2600, autoKalorien: 'an', kalorienLetzte: null, kalorienDatum: '' });
  await store.speichern('koerper', { datum: vor(14), kg: 84, bauch: 0 });
  await store.speichern('koerper', { datum: vor(7), kg: 83.95, bauch: 0 });
  await fortschritt.formulare.koerper({ werte: { datum: vor(0), kg: '83,9', bauch: '' } });
  const e = store.getEinstellungen();
  assert.equal(e.kcalZiel, 2450);
  assert.equal(e.kalorienLetzte.alt, 2600);
  assert.equal(e.kalorienLetzte.neu, 2450);
  assert.equal(e.kg, 83.9, 'Körpergewicht für die Schätzung ist aktuell');

  // Gleicher Tag: der Eintrag wird ersetzt, nicht doppelt angelegt
  await fortschritt.formulare.koerper({ werte: { datum: vor(0), kg: '83,9', bauch: '89' } });
  assert.equal(store.alle('koerper').filter((k) => k.datum === vor(0)).length, 1);

  // Automatik aus: nichts ändert sich
  store.setEinstellungen({ autoKalorien: 'aus', kcalZiel: 2600, kalorienLetzte: null, kalorienDatum: '' });
  await fortschritt.formulare.koerper({ werte: { datum: vor(0), kg: '83,9', bauch: '' } });
  assert.equal(store.getEinstellungen().kcalZiel, 2600);
});

test('Coach-Antworten: Schwächen und Zeit landen in den Einstellungen und im Plan', async () => {
  await einstellungen.formulare.ziele({ werte: { zielGewicht: '80', zielBauch: '', autoKalorien: 'an', schwaeche: ['Beine', 'Core'], minuten: '60' } });
  const e = store.getEinstellungen();
  assert.deepEqual(e.schwaechen, ['Beine', 'Core']);
  assert.equal(e.minuten, 60);
  const v = plan.coachVorlage();
  assert.equal(v[0].slots.length, 4, 'Tag A: Beine-Schwäche als zusätzlicher Slot');
  assert.equal(v[2].slots.length, 4, 'Tag C: Core-Schwäche als zusätzlicher Slot');
  assert.equal(v[1].slots.length, 3, 'Tag B unverändert');
});
