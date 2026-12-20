// Tests für Coach-Antworten (Schwächen, Zeit), Körperwerte und Kalorien-Automatik.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { VORLAGE } from '../js/seed.js';

const JETZT = new Date(2026, 11, 17);
const anzahlSlots = (v) => Object.fromEntries(v.map((t) => [t.tag, t.slots.length]));
const k = (datum, kg, bauch = 0) => ({ datum, kg, bauch });

test('Schwächen: jede Schwäche bekommt eine Zusatzübung am passenden Tag', () => {
  const basis = anzahlSlots(VORLAGE);
  const v = anzahlSlots(L.vorlageMitSchwaechen(VORLAGE, ['Beine', 'Brust', 'Core'], 60));
  assert.equal(v.A, basis.A + 1);
  assert.equal(v.B, basis.B + 1);
  assert.equal(v.C, basis.C + 1);
  assert.equal(v.D, basis.D, 'Ausdauertag bleibt');
});

test('Schwächen: bei bis 45 Min. nur die erste, ohne Schwäche nichts', () => {
  const basis = anzahlSlots(VORLAGE);
  const kurz = anzahlSlots(L.vorlageMitSchwaechen(VORLAGE, ['Brust', 'Beine'], 45));
  assert.equal(kurz.B, basis.B + 1, 'Brust zuerst angegeben');
  assert.equal(kurz.A, basis.A, 'Beine kommt bei 45 Min. nicht dazu');
  assert.deepEqual(anzahlSlots(L.vorlageMitSchwaechen(VORLAGE, [], 90)), basis);
});

test('Schwächen: die Vorlage selbst bleibt unverändert', () => {
  const vorher = JSON.stringify(VORLAGE);
  L.vorlageMitSchwaechen(VORLAGE, ['Beine'], 90);
  assert.equal(JSON.stringify(VORLAGE), vorher);
});

test('Trend: Gewicht pro Woche über die letzten drei Wochen', () => {
  const t = L.koerperTrend([k('2026-12-01', 84), k('2026-12-08', 83.6), k('2026-12-15', 83.4)], JETZT);
  assert.equal(t.anzahl, 3);
  assert.equal(t.wochen, 2);
  assert.ok(Math.abs(t.prozentProWoche + 0.357) < 0.01);
  assert.equal(t.bauchProWoche, null, 'ohne Bauchwerte kein Bauch-Trend');
});

test('Trend: Bauchumfang pro Woche', () => {
  const t = L.koerperTrend([k('2026-12-01', 84, 90), k('2026-12-15', 83.5, 89)], JETZT);
  assert.equal(t.bauchProWoche, -0.5);
});

test('Trend: ein Eintrag reicht nicht', () => {
  assert.equal(L.koerperTrend([k('2026-12-15', 83)], JETZT), null);
});

const einst = (extra = {}) => ({ zielGewicht: 80, kcalZiel: 2600, autoKalorien: 'an', ...extra });
const stehend = [k('2026-12-01', 84), k('2026-12-08', 83.95), k('2026-12-15', 83.9)];

test('Kalorien: steht das Gewicht beim Abnehmen still, sinkt das Ziel um 150 kcal', () => {
  const v = L.kalorienCheck({ koerper: stehend, einst: einst(), jetzt: JETZT });
  assert.equal(v.alt, 2600);
  assert.equal(v.neu, 2450);
  assert.equal(v.untergrenze, false);
});

test('Kalorien: nimmt das Gewicht gut ab, bleibt alles wie es ist', () => {
  const gut = [k('2026-12-01', 84), k('2026-12-08', 83.4), k('2026-12-15', 82.8)];
  assert.equal(L.kalorienCheck({ koerper: gut, einst: einst(), jetzt: JETZT }), null);
});

test('Kalorien: fällt das Gewicht zu schnell, steigt das Ziel um 150 kcal', () => {
  const schnell = [k('2026-12-01', 84), k('2026-12-08', 83), k('2026-12-15', 82.1)];
  const v = L.kalorienCheck({ koerper: schnell, einst: einst(), jetzt: JETZT });
  assert.equal(v.neu, 2750);
});

test('Kalorien: am Minimum bleibt es, mit Hinweis', () => {
  const v = L.kalorienCheck({ koerper: stehend, einst: einst({ kcalZiel: 1500 }), jetzt: JETZT });
  assert.equal(v.neu, 1500);
  assert.equal(v.untergrenze, true);
});

test('Kalorien: Automatik aus heißt aus', () => {
  assert.equal(L.kalorienCheck({ koerper: stehend, einst: einst({ autoKalorien: 'aus' }), jetzt: JETZT }), null);
});

test('Kalorien: höchstens alle 14 Tage eine Änderung', () => {
  assert.equal(L.kalorienCheck({ koerper: stehend, einst: einst({ kalorienDatum: '2026-12-10' }), jetzt: JETZT }), null);
});

test('Kalorien: ohne Ziel oder mit erreichtem Ziel passiert nichts', () => {
  assert.equal(L.kalorienCheck({ koerper: stehend, einst: einst({ zielGewicht: 0 }), jetzt: JETZT }), null);
  assert.equal(L.kalorienCheck({ koerper: stehend, einst: einst({ zielGewicht: 84 }), jetzt: JETZT }), null);
});

test('Kalorien: zu wenige Einträge reichen nicht', () => {
  assert.equal(L.kalorienCheck({ koerper: [k('2026-12-01', 84), k('2026-12-15', 83.9)], einst: einst(), jetzt: JETZT }), null);
});
