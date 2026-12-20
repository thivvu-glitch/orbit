// Tests für die Übungsdatenbank: Umwandlung, Suche, Pool und Blockbau mit Datenbank-Übungen (ohne Netz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ausDatenbank, suche, bildUrl, dbId2Id, datenbankSetzen, datenbankPool, datenbankUebung } from '../js/uebungsdb.js';
import { baueBlock } from '../js/logic.js';
import { VORLAGE, ALTE_UEBUNGEN, HAUPT } from '../js/seed.js';
import { FIXTURE } from './datenbank-fixture.mjs';

const finde = (id) => FIXTURE.find((e) => e.id === id);

test('Umwandlung: Kniebeuge kommt mit Fotos, Muskeln und Anleitung aus der Datenbank', () => {
  const u = ausDatenbank(finde('Barbell_Squat'));
  assert.equal(u.id, 'db-barbell-squat');
  assert.equal(u.name, 'Barbell Squat');
  assert.equal(u.gruppe, 'Beine');
  assert.equal(u.typ, 'Haupt', 'Hauptübung aus der Liste im Seed');
  assert.equal(u.geraet, 'Langhantel');
  assert.equal(u.bild, bildUrl('Barbell_Squat', 0));
  assert.equal(u.bild2, bildUrl('Barbell_Squat', 1));
  assert.equal(u.anleitung, 'Schritt 1 für Barbell Squat.\nSchritt 2 für Barbell Squat.');
  assert.equal(u.muskeln, 'Oberschenkel vorne');
  assert.equal(u.sprache, 'en');
  assert.equal(u.dbId, 'Barbell_Squat');
});

test('Umwandlung: Kurzhantel-Curl ist eine Zusatzübung mit 1,25 kg Schritt', () => {
  const u = ausDatenbank(finde('Dumbbell_Bicep_Curl'));
  assert.equal(u.typ, 'Zusatz');
  assert.equal(u.gruppe, 'Arme');
  assert.equal(u.schritt, 1.25);
  assert.equal(u.bild2, bildUrl('Dumbbell_Bicep_Curl', 1));
});

test('Umwandlung: Laufen ist Ausdauer und hat nur ein Foto', () => {
  const u = ausDatenbank(finde('Running_Treadmill'));
  assert.equal(u.typ, 'Ausdauer');
  assert.equal(u.gruppe, 'Ausdauer');
  assert.equal(u.bild2, '');
});

test('Suche: jedes Wort muss am Wortanfang stehen, und die Muskelgruppe filtert', () => {
  datenbankSetzen(FIXTURE);
  const pool = datenbankPool();
  assert.deepEqual(suche(pool, 'row').map((e) => e.name), ['Bent Over Barbell Row']);
  assert.deepEqual(suche(pool, 'press').map((e) => e.name).sort(), [
    'Barbell Bench Press - Medium Grip', 'Dumbbell Shoulder Press', 'Incline Dumbbell Press', 'Leg Press',
  ].sort());
  assert.ok(suche(pool, '', 'Beine').every((e) => e.gruppe === 'Beine'));
  assert.equal(suche(pool, 'zzz').length, 0);
});

test('Pool: alle Übungen der Datenbank, auch Dehnen; nur Kraft-Zusatzübungen werden Zusatz', () => {
  datenbankSetzen(FIXTURE);
  const pool = datenbankPool();
  assert.equal(pool.length, FIXTURE.length, 'alle Einträge sind im Pool');
  const dehnen = pool.find((u) => u.dbId === 'Hamstring_Stretch');
  assert.equal(dehnen.typ, 'Sonstiges');
  assert.ok(datenbankUebung(dbId2Id('Hamstring_Stretch')), 'Nachschlagen klappt auch so');
  assert.equal(pool.find((u) => u.dbId === 'Barbell_Squat').typ, 'Haupt');
  assert.equal(pool.find((u) => u.dbId === 'Triceps_Pushdown').typ, 'Zusatz');
});

test('Blockbau: fixe Übungen aus der Vorlage, jeder Zusatz-Slot aus der Datenbank', () => {
  datenbankSetzen(FIXTURE);
  const pool = datenbankPool();
  const plan = baueBlock({ vorlage: VORLAGE, pool, training: [], blockNr: 1, start: new Date(2027, 0, 1) });
  assert.equal(plan.length, VORLAGE.reduce((n, t) => n + t.slots.length, 0), 'jeder Slot ist besetzt');
  assert.equal(plan[0].uebungId, dbId2Id('Barbell_Squat'));
  const ids = plan.map((p) => p.uebungId);
  assert.equal(new Set(ids).size, ids.length, 'keine doppelten Übungen');
  for (const z of plan) assert.ok(datenbankUebung(z.uebungId), `${z.uebungId} ist in der Datenbank`);
});

test('Blockbau: Hauptübungen der Liste sind alle in der Datenbank', () => {
  for (const h of HAUPT) assert.ok(finde(h.dbId), h.dbId);
});

test('Umstellung: alte Startübungen zeigen auf Datenbank-Ids, Schwimmen entfällt', () => {
  assert.equal(dbId2Id(ALTE_UEBUNGEN.kniebeuge), 'db-barbell-squat');
  assert.equal(dbId2Id(ALTE_UEBUNGEN.laufen), 'db-running-treadmill');
  assert.equal(ALTE_UEBUNGEN.schwimmen, null);
});
