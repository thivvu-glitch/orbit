// Tests für die Anbindung der Übungsdatenbank und das Ergänzen der Startdaten (ohne Netz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ausDatenbank, suche, bildUrl, gruppeVon } from '../js/uebungsdb.js';
import { ergaenzeUebungen } from '../js/logic.js';
import { UEBUNGEN } from '../js/seed.js';

const SQUAT = {
  id: 'Barbell_Squat', name: 'Barbell Squat', category: 'strength', mechanic: 'compound', equipment: 'barbell',
  primaryMuscles: ['quadriceps'], secondaryMuscles: ['glutes', 'hamstrings'],
  instructions: ['Step under the bar.', 'Squat down.'], images: ['Barbell_Squat/0.jpg', 'Barbell_Squat/1.jpg'],
};
const CURL = {
  id: 'Dumbbell_Bicep_Curl', name: 'Dumbbell Bicep Curl', category: 'strength', mechanic: 'isolation', equipment: 'dumbbell',
  primaryMuscles: ['biceps'], secondaryMuscles: [], instructions: ['Curl.'], images: ['a/0.jpg', 'a/1.jpg'],
};
const LAUF = {
  id: 'Running_Treadmill', name: 'Running, Treadmill', category: 'cardio', mechanic: 'compound', equipment: 'machine',
  primaryMuscles: ['quadriceps'], secondaryMuscles: [], instructions: [], images: ['b/0.jpg'],
};

test('Bild-Link zeigt auf die Datenbank auf GitHub', () => {
  assert.equal(bildUrl('Barbell_Squat', 1), 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Squat/1.jpg');
  assert.equal(bildUrl(''), '');
});

test('Datenbank-Eintrag wird zu einer Pool-Zeile auf Deutsch', () => {
  const u = ausDatenbank(SQUAT);
  assert.equal(u.id, 'db-barbell-squat');
  assert.equal(u.gruppe, 'Beine');
  assert.equal(u.typ, 'Zusatz');
  assert.equal(u.geraet, 'Langhantel');
  assert.equal(u.schritt, 2.5);
  assert.equal(u.muskeln, 'Oberschenkel vorne');
  assert.equal(u.muskeln2, 'Gesäss, Beinbeuger');
  assert.equal(u.anleitung, 'Step under the bar.\nSquat down.');
  assert.equal(u.sprache, 'en');
  assert.match(u.bild2, /Barbell_Squat\/1\.jpg$/);
});

test('Isolationsübung bekommt tieferen MET, Ausdauer den Typ Ausdauer', () => {
  assert.equal(ausDatenbank(CURL).met, 3.5);
  assert.equal(ausDatenbank(CURL).gruppe, 'Arme');
  const lauf = ausDatenbank(LAUF);
  assert.equal(lauf.typ, 'Ausdauer');
  assert.equal(lauf.gruppe, 'Ausdauer');
  assert.equal(lauf.bild2, '', 'nur ein Bild vorhanden');
});

test('Suche findet nach Wörtern und Muskelgruppe', () => {
  const liste = [SQUAT, CURL, LAUF];
  assert.deepEqual(suche(liste, 'squat').map((e) => e.id), ['Barbell_Squat']);
  assert.deepEqual(suche(liste, 'dumbbell curl').map((e) => e.id), ['Dumbbell_Bicep_Curl']);
  assert.deepEqual(suche(liste, '', 'Arme').map((e) => e.id), ['Dumbbell_Bicep_Curl']);
  assert.equal(gruppeVon(LAUF), 'Ausdauer');
  const wurf = { ...CURL, id: 'Ball_Throw', name: 'Medicine Ball Throw' };
  assert.deepEqual(suche([wurf], 'row'), [], '"row" findet nicht "Throw"');
});

test('Startdaten: Kraftübungen haben Foto, Anleitung und Datenbank-Eintrag', () => {
  for (const u of UEBUNGEN.filter((x) => x.typ !== 'Ausdauer')) {
    assert.ok(u.dbId, `${u.id} hat dbId`);
    assert.match(u.bild, /^https:\/\/raw\.githubusercontent\.com\//, `${u.id} hat Bild`);
    assert.ok(u.anleitung.split('\n').length >= 3, `${u.id} hat Anleitung`);
  }
});

test('Ergänzen füllt nur leere Felder und lässt eigene Fotos stehen', () => {
  const alt = [
    { id: 'kniebeuge', name: 'Kniebeuge', bild: '' },
    { id: 'bankdruecken', name: 'Bankdrücken', bild: 'assets/uebungen/bank.jpg' },
    { id: 'eigene', name: 'Eigene', bild: '' },
  ];
  const neu = ergaenzeUebungen(alt, UEBUNGEN);
  const kb = neu.find((u) => u.id === 'kniebeuge');
  const bank = neu.find((u) => u.id === 'bankdruecken');
  assert.match(kb.bild, /Barbell_Squat\/0\.jpg$/);
  assert.ok(kb.anleitung.length > 20);
  assert.equal(bank.bild, 'assets/uebungen/bank.jpg', 'eigenes Foto bleibt');
  assert.ok(!neu.some((u) => u.id === 'eigene'), 'unbekannte Übung bleibt unverändert');
  assert.deepEqual(ergaenzeUebungen(neu.concat(alt.slice(2)), UEBUNGEN).filter((u) => u.id === 'kniebeuge'), [], 'zweiter Lauf ändert nichts');
});
