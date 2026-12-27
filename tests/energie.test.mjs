// Energie, Gewichtstrend, Farben, Titelbilder und Symbole: reine Rechenfunktionen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/energie.js';
import { farbFilterWerte, simuliereFilter, hexZuRgb, sichtbar, variablen, designVon, luminanz } from '../js/farbe.js';
import { titelbild, motivFuer, MOTIVE } from '../js/titelbild.js';
import { symbolFuer } from '../js/symbole.js';

test('Grundumsatz nach Mifflin-St Jeor', () => {
  assert.equal(E.grundumsatz({ kg: 80, cm: 180, alter: 30, geschlecht: 'm' }), 1780);
  assert.equal(E.grundumsatz({ kg: 60, cm: 165, alter: 30, geschlecht: 'w' }), 1320);
  assert.equal(E.grundumsatz({ kg: 80, cm: 0, alter: 30 }), null);
  assert.equal(E.alltagsVerbrauch({ kg: 80, cm: 180, alter: 30, alltag: 'teils' }), 2492);
  assert.equal(E.alltagsVerbrauch({ kg: 80, eigenerBedarf: 2500 }), 2500);
});

test('Protein-Ziel: 2 g pro kg, auf 5 g gerundet', () => {
  assert.equal(E.proteinZiel(83), 165);
  assert.equal(E.proteinZiel(83, 150), 150);
});

test('Tag bewerten: Rekomposition', () => {
  assert.equal(E.bewerteTag(-300, 'rekomp').stufe, 'perfekt');
  assert.equal(E.bewerteTag(-150, 'rekomp').stufe, 'perfekt');
  assert.equal(E.bewerteTag(50, 'rekomp').stufe, 'knapp');
  assert.equal(E.bewerteTag(400, 'rekomp').stufe, 'nein');
  assert.equal(E.bewerteTag(-900, 'rekomp').stufe, 'nein');
  assert.equal(E.bewerteTag(null, 'rekomp').stufe, 'leer');
  assert.equal(E.bewerteTag(100, 'halten').stufe, 'perfekt');
  assert.equal(E.fettGramm(-770), -100);
});

test('Heute: Rest bis zum Ziel, darüber gibt es eine Warnung', () => {
  const profil = { kg: 80, cm: 180, alter: 30, alltag: 'sitzend' };
  const daten = { essen: [{ datum: '2026-12-27', kcal: 800, eiweiss: 40 }], einheiten: [{ datum: '2026-12-27', kcal: 250 }], profil };
  const t = E.tag('2026-12-27', daten);
  assert.deepEqual([t.gegessen, t.training, t.verbrauch, t.bilanz], [800, 250, 2475, -1675]);
  const stand = E.heuteStand(t, 'rekomp');
  assert.equal(stand.ziel, 2475 - 325);
  assert.equal(stand.stufe, 'offen');
  const voll = E.heuteStand({ ...t, gegessen: 2500 }, 'rekomp');
  assert.equal(voll.stufe, 'nein');
});

test('Woche: Schnitt nur über Tage mit Einträgen', () => {
  const s = E.wochenSchnitt([{ bilanz: -400 }, { bilanz: null }, { bilanz: -200 }]);
  assert.deepEqual([s.tage, s.schnitt, s.grammProWoche], [2, -300, -273]);
  assert.equal(E.wochenSchnitt([{ bilanz: null }]), null);
});

test('Gewicht: 7-Tage-Schnitt und Veränderung', () => {
  const v = E.gewichtsVerlauf([
    { datum: '2026-12-01', kg: 84 },
    { datum: '2026-12-02', kg: 83.6 },
    { datum: 'kaputt', kg: 50 },
    { datum: '2026-12-20', kg: 82.8 },
    { datum: '2026-12-21', kg: 83 },
  ]);
  assert.equal(v.length, 4);
  assert.equal(v[1].schnitt, 83.8);
  assert.equal(v[3].schnitt, 82.9);
  assert.equal(E.gewichtsAenderung(v, 14, new Date(2026, 11, 21)), -0.9);
});

test('Farbfilter färbt die Zeichnungen genau ein', () => {
  for (const hex of ['#6BD15A', '#6EC3EA', '#EE6A5F', '#E6E6E6']) {
    const r = farbFilterWerte(hex);
    const ist = simuliereFilter(r.werte.map(Math.round));
    const soll = hexZuRgb(hex);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(ist[i] - soll[i]) <= 4, `${hex}: ${ist} statt ${soll}`);
  }
});

test('Zu dunkle Farben werden aufgehellt, Standard bleibt Oliv', () => {
  assert.ok(luminanz(hexZuRgb(sichtbar('#102030'))) >= 0.18);
  assert.equal(sichtbar('#A4C06D'), '#A4C06D');
  const v = variablen(designVon({}));
  assert.equal(v['--grund'], '#0A0C07');
  assert.equal(v['--zeichnung-filter'], 'none');
  assert.equal(variablen(designVon({ design: { akzent: '#2050FF' } }))['--auf-ak'], '#FFFFFF');
});

test('Titelbild: gleich bei gleichem Text, jedes Motiv zeichnet', () => {
  assert.equal(titelbild('Push Day', 2), titelbild('Push Day', 2));
  assert.notEqual(titelbild('Push Day', 2), titelbild('Pull Day', 2));
  for (let i = 0; i < MOTIVE.length; i++) assert.doesNotMatch(titelbild('Beine', i), /NaN|undefined/);
  assert.ok(motivFuer('Beine') >= 0 && motivFuer('Beine') < MOTIVE.length);
});

test('Symbol passend zur Mahlzeit', () => {
  assert.equal(symbolFuer('Linsen-Curry mit Reis'), '🍛');
  assert.equal(symbolFuer('Proteinshake Vanille'), '🥤');
  assert.equal(symbolFuer('Birchermüesli'), '🥣');
  assert.equal(symbolFuer('Paal Tea'), '🍵');
  assert.equal(symbolFuer('Irgendwas'), '🍽️');
});
