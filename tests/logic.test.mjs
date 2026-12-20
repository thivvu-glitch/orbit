// Tests für die Rechenlogik und die Datenschicht (ohne Browser).
// Ausführen: npm test   (Node 20+, keine Abhängigkeiten)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { datenbankSetzen, datenbankPool, dbId2Id } from '../js/uebungsdb.js';
import { FIXTURE } from './datenbank-fixture.mjs';

datenbankSetzen(FIXTURE);

// Donnerstag, 17. Dezember 2026 (lokale Zeit)
const JETZT = new Date(2026, 11, 17);

test('Haushalt: Wochenaufgabe gilt ab Montag als erledigt', () => {
  assert.equal(L.istErledigt({ letzte: '2026-12-14' }, 'woche', JETZT), true, 'Montag');
  assert.equal(L.istErledigt({ letzte: '2026-12-13' }, 'woche', JETZT), false, 'Sonntag davor');
  assert.equal(L.istErledigt({ letzte: '' }, 'woche', JETZT), false, 'nie gemacht');
});

test('Haushalt: Monatsaufgabe gilt im laufenden Kalendermonat', () => {
  assert.equal(L.istErledigt({ letzte: '2026-12-02' }, 'monat', JETZT), true);
  assert.equal(L.istErledigt({ letzte: '2026-11-30' }, 'monat', JETZT), false);
});

test('Vorschlag: ohne Daten kein Gewicht', () => {
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, []);
  assert.equal(v.gewicht, null);
});

test('Vorschlag: alle Sätze geschafft, RPE ≤ 8 → Schritt addieren', () => {
  const training = [
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 7 },
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 8 },
  ];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 102.5);
  assert.equal(v.delta, 2.5);
});

test('Vorschlag: nicht alle Wiederholungen → Gewicht halten', () => {
  const training = [
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 7 },
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 4, zielWdh: 5, rpe: 8 },
  ];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 100);
  assert.equal(v.delta, 0);
});

test('Vorschlag: sehr schwer (RPE ≥ 9.5) → kein Anstieg', () => {
  const training = [{ uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 9.5 }];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 100);
  assert.match(v.text, /Sehr schwer/);
});

test('kcal: MET × kg × Stunden, gerundet', () => {
  assert.equal(L.kcal(5, 80, 60), 400);
  assert.equal(L.kcal(9.8, 70, 30), 343);
  assert.equal(L.kcal(5, 80, 0), 0);
});

test('serie: bester Epley-Wert pro Tag, nur die letzten 8 Tage', () => {
  const t = [
    { uebungId: 'k', datum: '2026-12-01', gewicht: 100, wdh: 5 }, // 116.67
    { uebungId: 'k', datum: '2026-12-01', gewicht: 80, wdh: 10 }, // 106.67
    { uebungId: 'x', datum: '2026-12-01', gewicht: 300, wdh: 1 }, // andere Übung
  ];
  assert.deepEqual(L.serie('k', t), [{ datum: '2026-12-01', e1rm: 117 }]);

  const viele = Array.from({ length: 10 }, (_, i) => ({
    uebungId: 'k', datum: `2026-12-${String(i + 1).padStart(2, '0')}`, gewicht: 50, wdh: 5,
  }));
  const serie = L.serie('k', viele);
  assert.equal(serie.length, 8);
  assert.equal(serie[0].datum, '2026-12-03');
});

test('naechsteTag: rotiert durch A, B, C, D', () => {
  const plan = [{ tag: 'A' }, { tag: 'B' }, { tag: 'C' }, { tag: 'D' }];
  assert.equal(L.naechsteTag(plan, []), 'A');
  assert.equal(L.naechsteTag(plan, [{ datum: '2026-12-14', tag: 'A' }]), 'B');
  assert.equal(L.naechsteTag(plan, [{ datum: '2026-12-14', tag: 'D' }]), 'A');
  assert.equal(L.naechsteTag([], []), null);
});

test('baueBlock: feste Übungen bleiben, Rotation nimmt die am längsten nicht trainierte', () => {
  // Leg Press nie trainiert → wird zuerst gewählt; danach Hip Thrust (ältestes Datum unter den Übrigen)
  const training = [
    { uebungId: dbId2Id('Romanian_Deadlift'), datum: '2026-12-01' },
    { uebungId: dbId2Id('Split_Squat_with_Dumbbells'), datum: '2026-12-10' },
    { uebungId: dbId2Id('Barbell_Hip_Thrust'), datum: '2026-11-01' },
  ];
  const plan = L.baueBlock({
    vorlage: [
      {
        tag: 'A', name: 'Test',
        slots: [
          { db: 'Barbell_Squat', saetze: 3, wdh: 5 },
          { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10 },
          { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10 },
        ],
      },
    ],
    pool: datenbankPool(),
    training,
    blockNr: 2,
    start: new Date(2027, 3, 1),
  });
  assert.equal(plan[0].uebungId, dbId2Id('Barbell_Squat'));
  assert.equal(plan[1].uebungId, dbId2Id('Leg_Press'));
  assert.equal(plan[2].uebungId, dbId2Id('Barbell_Hip_Thrust'));
  assert.equal(plan[1].id, 'b2-A-2');
});

test('blockEnde: drei Monate nach Blockstart', () => {
  const plan = [{ block: 1, start: '2027-01-01' }];
  const ende = L.blockEnde(plan, 1);
  assert.equal(L.iso(ende), '2027-04-01');
  assert.equal(L.aktuellerBlock(plan), 1);
});

test('ics: Termine mit Uhrzeit, Aufgaben als Ganztag, Sonderzeichen escaped', () => {
  const text = L.ics(
    [{ id: 't1', datum: '2026-12-20', zeit: '18:30', dauer: 60, titel: 'Training, Kurs; Halle' }],
    [{ id: 'a1', titel: 'Ausmisten', faellig: '2026-12-31' }, { id: 'a2', titel: 'ohne Datum' }],
  );
  assert.ok(text.startsWith('BEGIN:VCALENDAR'));
  assert.ok(text.endsWith('END:VCALENDAR'));
  assert.ok(text.includes('DTSTART:20261220T183000'));
  assert.ok(text.includes('DURATION:PT60M'));
  assert.ok(text.includes('SUMMARY:Training\\, Kurs\\; Halle'));
  assert.ok(text.includes('DTSTART;VALUE=DATE:20261231'));
  assert.ok(text.includes('DTEND;VALUE=DATE:20270101'));
  assert.ok(!text.includes('ohne Datum'), 'Aufgabe ohne Fälligkeit fehlt im Kalender');
  assert.equal(text.split('BEGIN:VEVENT').length - 1, 2);
});

// ---------- Datenschicht: lokal und mit (simuliertem) Apps-Script-Backend ----------

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k),
};
const store = await import('../js/store.js');

test('store: lokal starten, speichern, löschen', async () => {
  await store.init();
  assert.equal(store.alle('uebungen').length, 0, 'Übungen kommen aus der Datenbank, nicht aus dem Speicher');

  const gespeichert = await store.speichern('einkauf', { titel: 'Milch', erledigt: false });
  assert.ok(gespeichert.id, 'bekommt eine id');
  assert.ok(gespeichert.aktualisiert, 'bekommt einen Zeitstempel');
  assert.equal(store.alle('einkauf').length, 1);

  await store.entfernen('einkauf', gespeichert.id);
  assert.equal(store.alle('einkauf').length, 0);
});

test('store: mit Sheets-URL wird Liste geholt und Anfrage im richtigen Format gesendet', async () => {
  const gesendet = [];
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    gesendet.push({ url, opts, body });
    if (body.action === 'list') return { json: async () => ({ ok: true, rows: [] }) };
    return { json: async () => ({ ok: true }) };
  };
  store.setEinstellungen({ url: 'https://example.test/exec', token: 'GEHEIM' });
  await store.init();

  assert.equal(gesendet[0].body.action, 'list');
  assert.equal(gesendet[0].body.token, 'GEHEIM');
  assert.equal(gesendet[0].body.collection, 'uebungen');
  assert.equal(gesendet[0].opts.headers['Content-Type'], 'text/plain;charset=utf-8', 'kein CORS-Preflight');
  // Leere Tabellen werden mit Startdaten gefüllt
  assert.equal(store.alle('uebungen').length, 0);
});


test('Phasen: Woche 1–4 Aufbau, 5–8 Kraft, 9–11 Peak, ab 12 Test', () => {
  assert.equal(L.phaseVon(1).name, 'Aufbau');
  assert.equal(L.phaseVon(5).name, 'Kraft');
  assert.equal(L.phaseVon(11).name, 'Peak');
  assert.equal(L.phaseVon(13).name, 'Test');
  assert.equal(L.blockWoche('2027-01-01', new Date(2026, 11, 20)), 1, 'vor dem Start Woche 1');
  assert.equal(L.blockWoche('2027-01-01', new Date(2027, 0, 8)), 2);
});

test('Zielgewicht: Start aus dem Plan, danach nach RPE', () => {
  const u = { id: 'k', typ: 'Haupt', schritt: 2.5 };
  const pz = { startgewicht: 170, wdh: 5, saetze: 3 };
  const ziel = L.zielFuer(u, pz, L.phaseVon(1));
  assert.deepEqual(ziel, { saetze: 4, wdh: 8, rpe: 7 });
  assert.equal(L.zielGewicht({ uebung: u, planZeile: pz, training: [], ziel }).gewicht, 145);
  const leicht = [1, 2, 3, 4].map((satz) => ({ uebungId: 'k', datum: '2027-01-04', satz, gewicht: 140, wdh: 8, zielWdh: 8, rpe: 6 }));
  const schwer = leicht.map((t) => ({ ...t, rpe: 9.5 }));
  assert.ok(L.zielGewicht({ uebung: u, planZeile: pz, training: leicht, ziel }).gewicht > 140, 'leicht → mehr Gewicht');
  assert.ok(L.zielGewicht({ uebung: u, planZeile: pz, training: schwer, ziel }).gewicht < 140, 'sehr schwer → weniger');
  const r = L.zielGewicht({ uebung: u, planZeile: pz, training: leicht, ziel });
  assert.ok(r.gewicht <= 145, 'höchstens zwei Schritte pro Einheit');
  assert.match(r.text, /Letztes Mal 4×8 mit 140 kg bei RPE 6/);
});

test('Zielgewicht: Übungen ohne Gewicht behalten Planwerte', () => {
  const plank = { id: 'p', typ: 'Zusatz', schritt: 0 };
  const ziel = L.zielFuer(plank, { saetze: 3, wdh: 45 }, L.phaseVon(1));
  assert.equal(ziel.wdh, 45);
  assert.equal(L.zielGewicht({ uebung: plank, planZeile: {}, training: [], ziel }).gewicht, null);
});

test('e1rm rechnet Wiederholungen im Tank ein', () => {
  assert.equal(Math.round(L.e1rm(150, 3, 8)), 175);
  assert.equal(Math.round(L.e1rm(100, 5)), 117);
});

test('laufenderBlock: der letzte begonnene, sonst der erste', () => {
  const plan = [{ block: 1, start: '2027-01-01' }, { block: 2, start: '2027-03-26' }];
  assert.equal(L.laufenderBlock(plan, new Date(2026, 11, 20)), 1);
  assert.equal(L.laufenderBlock(plan, new Date(2027, 1, 1)), 1);
  assert.equal(L.laufenderBlock(plan, new Date(2027, 3, 1)), 2);
  assert.equal(L.laufenderBlock([], new Date()), 0);
});

test('baueBlock: Geräte-Filter lässt fehlende Geräte weg', () => {
  const plan = L.baueBlock({
    vorlage: [{ tag: 'A', name: 'T', slots: [{ gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10 }] }],
    pool: datenbankPool(),
    training: [],
    blockNr: 1,
    start: new Date(2027, 0, 1),
    geraete: ['Kurzhantel'],
  });
  assert.equal(plan[0].uebungId, dbId2Id('Split_Squat_with_Dumbbells'));
});

test('Coach erkennt Stillstand und neuen Bestwert', () => {
  const u = [{ id: 'b', name: 'Bankdrücken' }];
  const flach = ['01', '02', '03', '04'].map((d, i) => ({ uebungId: 'b', datum: `2027-01-${d}`, gewicht: i === 0 ? 105 : 100, wdh: 5 }));
  assert.match(L.coachHinweise(u, flach)[0], /steigt seit 3 Einheiten nicht/);
  const hoch = ['01', '02'].map((d, i) => ({ uebungId: 'b', datum: `2027-01-${d}`, gewicht: 100 + i * 5, wdh: 5 }));
  assert.match(L.coachHinweise(u, hoch)[0], /Neuer geschätzter Bestwert/);
});
